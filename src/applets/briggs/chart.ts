/**
 * How far off the estimate is after each square root, on a log scale. One
 * series, so the heading names it and there's no legend. The dashed line is
 * where five-figure tables stop being safe. Hover for the error broken down.
 */
import type { ErrorParts, Halving } from './model';

const M = { top: 22, right: 16, bottom: 34, left: 54 };
const H = 250;
const Y_LO = -14;
const Y_HI = 0;
const SAFE = 5e-6;

export interface ErrorChartInput {
  run: Halving[];
  parts: ErrorParts[];
  /** Halvings taken so far. */
  current: number;
  /** Show the halvings not taken yet, faintly. */
  ahead: boolean;
}

const sup = (n: number) =>
  (n < 0 ? '⁻' : '') +
  String(Math.abs(n))
    .split('')
    .map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])
    .join('');

/** 6.1×10⁻⁶, with a proper minus sign. */
export function sci(v: number): string {
  if (Math.abs(v) < 1e-15) return '0';
  const [m, ex] = v.toExponential(1).split('e');
  return `${m!.replace('-', '−')}×10${sup(Number(ex))}`;
}

export class ErrorChart {
  private readonly svg: SVGSVGElement;
  private readonly tip: HTMLDivElement;
  private W = 600;
  private input: ErrorChartInput | null = null;

  constructor(
    host: HTMLElement,
    private readonly tableHost: HTMLElement,
  ) {
    host.classList.add('chart');
    host.innerHTML = `<svg role="img" aria-label="Error in the estimate of the logarithm after each square root"></svg><div class="chart-tip" hidden></div>`;
    this.svg = host.querySelector('svg')!;
    this.tip = host.querySelector('.chart-tip')!;
    this.svg.addEventListener('pointermove', (ev) => this.hover(ev));
    this.svg.addEventListener('pointerleave', () => this.clear());
    new ResizeObserver(() => this.draw()).observe(host);
  }

  set(input: ErrorChartInput) {
    this.input = input;
    this.draw();
    this.renderTable();
  }

  private get maxN() {
    const i = this.input!;
    return i.ahead ? i.run.length - 1 : Math.max(20, i.current + 4);
  }
  private x = (n: number) => M.left + (n / this.maxN) * (this.W - M.left - M.right);
  private y = (e: number) => {
    const l = Math.max(Y_LO, Math.min(Y_HI, Math.log10(Math.max(Math.abs(e), 1e-300))));
    return M.top + ((Y_HI - l) / (Y_HI - Y_LO)) * (H - M.top - M.bottom);
  };

  private draw() {
    if (!this.input) return;
    this.W = Math.max(280, Math.round(this.svg.getBoundingClientRect().width || 600));
    this.svg.setAttribute('viewBox', `0 0 ${this.W} ${H}`);
    const { x, y } = this;
    const { parts, current } = this.input;
    const out: string[] = [];
    for (let p = Y_HI; p >= Y_LO; p -= 2) {
      const yy = y(10 ** p);
      out.push(`<line class="grid" x1="${M.left}" x2="${this.W - M.right}" y1="${yy}" y2="${yy}"/>`);
      out.push(`<text class="axis" x="${M.left - 6}" y="${yy + 4}" text-anchor="end">10${sup(p)}</text>`);
    }
    const step = this.maxN > 40 ? 10 : 5;
    for (let n = 0; n <= this.maxN; n += step) {
      out.push(`<text class="axis" x="${x(n)}" y="${H - M.bottom + 16}" text-anchor="middle">${n}</text>`);
    }
    out.push(`<text class="axis-title" x="${M.left}" y="${H - 4}">square roots taken</text>`);
    out.push(`<text class="axis-title" x="${M.left - 48}" y="${M.top - 10}">how far off (log scale)</text>`);
    const ys = y(SAFE);
    out.push(`<line class="safe" x1="${M.left}" x2="${this.W - M.right}" y1="${ys}" y2="${ys}"/>`);
    out.push(`<text class="safe-label" x="${this.W - M.right - 4}" y="${ys - 6}" text-anchor="end">below here, five figures are right</text>`);

    const seg = (from: number, to: number) => {
      let d = '';
      let pen = false;
      for (let n = from; n <= to && n < parts.length; n++) {
        const e = parts[n]!.total;
        if (!Number.isFinite(e)) {
          pen = false;
          continue;
        }
        d += `${pen ? 'L' : 'M'}${x(n).toFixed(1)},${y(e).toFixed(1)}`;
        pen = true;
      }
      return d;
    };
    if (this.input.ahead) out.push(`<path class="ahead" d="${seg(current, parts.length - 1)}"/>`);
    out.push(`<path class="taken" d="${seg(0, current)}"/>`);
    for (let n = 0; n <= current && n < parts.length; n++) {
      const e = parts[n]!.total;
      if (Number.isFinite(e)) out.push(`<circle class="pt" cx="${x(n).toFixed(1)}" cy="${y(e).toFixed(1)}" r="${n === current ? 5 : 3}"/>`);
    }
    out.push(`<g class="hover-layer"></g>`);
    this.svg.innerHTML = out.join('');
  }

  private hover(ev: PointerEvent) {
    if (!this.input) return;
    const m = this.svg.getScreenCTM();
    if (!m) return;
    const px = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse()).x;
    const limit = this.input.ahead ? this.input.parts.length - 1 : this.input.current;
    const n = Math.max(0, Math.min(limit, Math.round(((px - M.left) / (this.W - M.left - M.right)) * this.maxN)));
    const p = this.input.parts[n]!;
    const h = this.input.run[n]!;
    const xx = this.x(n);
    const fin = Number.isFinite(p.total);
    this.svg.querySelector('.hover-layer')!.innerHTML =
      `<line class="crosshair" x1="${xx}" x2="${xx}" y1="${M.top}" y2="${H - M.bottom}"/>` +
      (fin ? `<circle class="hover-dot" cx="${xx}" cy="${this.y(p.total)}" r="5"/>` : '');
    const e = sci;
    this.tip.hidden = false;
    this.tip.innerHTML = fin
      ? `<b>${n} root${n === 1 ? '' : 's'}</b><br>log ≈ ${h.estimate.toFixed(8)}<br>off by ${e(p.total)}<br><span>straight-line step ${e(p.straight)}<br>rounding the roots ${e(p.rounding)}</span>`
      : `<b>${n} roots</b><br>10's root has rounded to exactly 1: nothing left to divide by.`;
    const box = this.svg.getBoundingClientRect();
    const sx = box.width / this.W;
    const left = xx * sx + 14;
    this.tip.style.left = `${left + 180 > box.width ? xx * sx - 186 : left}px`;
    this.tip.style.top = `${M.top}px`;
  }

  private clear() {
    this.svg.querySelector('.hover-layer')?.replaceChildren();
    this.tip.hidden = true;
  }

  private renderTable() {
    const i = this.input!;
    const last = i.ahead ? i.parts.length - 1 : i.current;
    const rows = i.parts
      .slice(0, last + 1)
      .map((p, n) =>
        Number.isFinite(p.total)
          ? `<tr><td>${n}</td><td>${i.run[n]!.estimate.toFixed(8)}</td><td>${p.total.toExponential(1)}</td><td>${p.straight.toExponential(1)}</td><td>${p.rounding.toExponential(1)}</td></tr>`
          : `<tr><td>${n}</td><td colspan="4">no estimate: the root of 10 has rounded to 1</td></tr>`,
      )
      .join('');
    this.tableHost.innerHTML = `<summary>Show as a table</summary><table class="data-table"><thead><tr><th>Roots</th><th>Estimate</th><th>Off by</th><th>Straight line</th><th>Rounding</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
}
