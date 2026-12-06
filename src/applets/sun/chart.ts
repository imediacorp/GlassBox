/**
 * Glare against court bearing: minutes a day that someone, at one end or the
 * other, is shooting into the sun. Two series (today, and the average over the
 * year), so a legend sits above the chart. Hover for values; click to turn the court.
 */
import { BEARINGS } from './model';

const M = { top: 26, right: 16, bottom: 34, left: 48 };
const H = 240;
const COLORS = { today: 'var(--lens)', year: 'var(--year)' };

export class GlareChart {
  private readonly svg: SVGSVGElement;
  private readonly tip: HTMLDivElement;
  private W = 600;
  private data: { today: number[]; year: number[] } | null = null;
  private bearing = 0;
  private yMax = 60;

  constructor(
    host: HTMLElement,
    private readonly tableHost: HTMLElement,
    private readonly onPick: (bearing: number) => void,
  ) {
    host.classList.add('chart');
    host.innerHTML = `<svg role="img" aria-label="Glare minutes per day against the court's bearing"></svg><div class="chart-tip" hidden></div>`;
    this.svg = host.querySelector('svg')!;
    this.tip = host.querySelector('.chart-tip')!;
    this.svg.addEventListener('pointermove', (ev) => this.hover(ev));
    this.svg.addEventListener('pointerleave', () => this.clearHover());
    this.svg.addEventListener('click', (ev) => this.onPick(this.bearingAt(this.localX(ev))));
    new ResizeObserver(() => this.draw()).observe(host);
  }

  set(data: { today: number[]; year: number[] }, bearing: number) {
    this.data = data;
    this.bearing = bearing;
    const top = Math.max(...data.today, ...data.year, 10);
    const step = top > 240 ? 60 : top > 100 ? 30 : top > 40 ? 15 : 5;
    this.yMax = Math.ceil(top / step) * step;
    this.draw();
    this.renderTable();
  }

  setBearing(bearing: number) {
    this.bearing = bearing;
    this.draw();
  }

  private x = (b: number) => M.left + (b / 180) * (this.W - M.left - M.right);
  private y = (v: number) => M.top + (1 - v / this.yMax) * (H - M.top - M.bottom);

  private bearingAt(px: number) {
    const b = ((px - M.left) / (this.W - M.left - M.right)) * 180;
    return Math.max(0, Math.min(180, Math.round(b)));
  }

  private localX(ev: PointerEvent): number {
    const m = this.svg.getScreenCTM();
    return m ? new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse()).x : 0;
  }

  private draw() {
    if (!this.data) return;
    this.W = Math.max(280, Math.round(this.svg.getBoundingClientRect().width || 600));
    this.svg.setAttribute('viewBox', `0 0 ${this.W} ${H}`);
    const { x, y } = this;
    const out: string[] = [];
    const step = this.yMax / (this.yMax >= 120 ? 4 : 3);
    for (let v = 0; v <= this.yMax + 1e-9; v += step) {
      out.push(`<line class="grid" x1="${M.left}" x2="${this.W - M.right}" y1="${y(v)}" y2="${y(v)}"/>`);
      out.push(`<text class="axis" x="${M.left - 6}" y="${y(v) + 4}" text-anchor="end">${Math.round(v)}</text>`);
    }
    const narrow = this.W < 420;
    for (let b = 0; b <= 180; b += narrow ? 45 : 30) {
      const lab = b === 0 || b === 180 ? 'N–S' : b === 90 ? 'E–W' : `${b}°`;
      out.push(`<text class="axis" x="${x(b)}" y="${H - M.bottom + 16}" text-anchor="middle">${lab}</text>`);
    }
    out.push(`<text class="axis-title" x="${M.left}" y="${H - 4}">court's long axis, degrees from north–south</text>`);
    out.push(`<text class="axis-title" x="${M.left - 40}" y="${M.top - 12}">glare, minutes per day</text>`);
    const path = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${x(BEARINGS[i]!).toFixed(1)},${y(v).toFixed(1)}`).join('');
    out.push(`<path d="${path(this.data.year)}" fill="none" stroke="${COLORS.year}" stroke-width="2" stroke-dasharray="6 4"/>`);
    out.push(`<path d="${path(this.data.today)}" fill="none" stroke="${COLORS.today}" stroke-width="2"/>`);
    const bx = x(this.bearing % 180);
    out.push(`<line class="your-court" x1="${bx}" x2="${bx}" y1="${M.top}" y2="${H - M.bottom}"/>`);
    out.push(`<text class="your-court-label" x="${bx + (bx > this.W - 90 ? -4 : 4)}" y="${M.top + 10}" text-anchor="${bx > this.W - 90 ? 'end' : 'start'}">your court</text>`);
    out.push(`<g class="hover-layer"></g>`);
    this.svg.innerHTML = out.join('');
  }

  private hover(ev: PointerEvent) {
    if (!this.data) return;
    const b = this.bearingAt(this.localX(ev));
    const i = Math.round(b / 2);
    const t = this.data.today[i]!;
    const yr = this.data.year[i]!;
    const bx = this.x(BEARINGS[i]!);
    this.svg.querySelector('.hover-layer')!.innerHTML = `
      <line class="crosshair" x1="${bx}" x2="${bx}" y1="${M.top}" y2="${H - M.bottom}"/>
      <circle class="hover-dot" cx="${bx}" cy="${this.y(t)}" r="4.5"/>
      <rect x="${bx - 4}" y="${this.y(yr) - 4}" width="8" height="8" fill="var(--year)" stroke="var(--night)" stroke-width="2"/>`;
    const box = this.svg.getBoundingClientRect();
    const sx = box.width / this.W;
    this.tip.hidden = false;
    this.tip.innerHTML = `<b>${BEARINGS[i]}° from north–south</b><br>Today: ${Math.round(t)} min<br>Year average: ${Math.round(yr)} min/day<br><span>Click to turn the court here</span>`;
    const left = bx * sx + 14;
    this.tip.style.left = `${left + 180 > box.width ? bx * sx - 186 : left}px`;
    this.tip.style.top = `${M.top}px`;
  }

  private clearHover() {
    this.svg.querySelector('.hover-layer')?.replaceChildren();
    this.tip.hidden = true;
  }

  private renderTable() {
    if (!this.data) return;
    const rows = BEARINGS.filter((b) => b % 10 === 0)
      .map((b) => {
        const i = b / 2;
        return `<tr><td>${b}°</td><td>${Math.round(this.data!.today[i]!)}</td><td>${Math.round(this.data!.year[i]!)}</td></tr>`;
      })
      .join('');
    this.tableHost.innerHTML = `<summary>Show as a table</summary><table class="data-table"><thead><tr><th>Bearing</th><th>Today (min)</th><th>Year average (min/day)</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
}
