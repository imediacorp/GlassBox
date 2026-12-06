/**
 * How much a misread angle costs, as a function of where you stand.
 * One series, so no legend: the heading names it. Hover for values; click to stand there.
 */
import { formatAngle } from '../../engine/tables';
import { inches } from '../../ui/format';
import { angleTo, bestBaseline, heightUncertainty } from './model';

export interface ChartInput {
  baseline: number;
  eye: number;
  height: number;
  graduation: number;
  minBaseline: number;
  maxBaseline: number;
}

const W = 640;
const H = 230;
const M = { top: 16, right: 20, bottom: 40, left: 48 };

export class ErrorChart {
  private input: ChartInput | null = null;
  private readonly svg: SVGSVGElement;
  private readonly tip: HTMLDivElement;
  private readonly tableBody: HTMLTableSectionElement;

  constructor(
    host: HTMLElement,
    tableHost: HTMLElement,
    private readonly onPick: (baseline: number) => void,
  ) {
    host.classList.add('chart');
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img"></svg><div class="chart-tip" hidden></div>`;
    this.svg = host.querySelector('svg')!;
    this.tip = host.querySelector('.chart-tip')!;
    tableHost.innerHTML =
      '<table class="data-table"><thead><tr><th scope="col">Distance from plumb line</th><th scope="col">Sighting angle</th><th scope="col">Height uncertainty</th></tr></thead><tbody></tbody></table>';
    this.tableBody = tableHost.querySelector('tbody')!;

    this.svg.addEventListener('pointermove', (ev) => this.hover(ev));
    this.svg.addEventListener('pointerleave', () => this.clearHover());
    this.svg.addEventListener('click', (ev) => {
      const b = this.baselineAt(ev);
      if (b !== null) this.onPick(b);
    });
  }

  private x = (b: number) => {
    const i = this.input!;
    return M.left + ((b - i.minBaseline) / (i.maxBaseline - i.minBaseline)) * (W - M.left - M.right);
  };

  private yMax = 1;
  private y = (inchesValue: number) => M.top + (1 - inchesValue / this.yMax) * (H - M.top - M.bottom);

  private err(b: number): number {
    const i = this.input!;
    return heightUncertainty(b, i.eye, i.height, i.graduation) * 12;
  }

  update(input: ChartInput): void {
    this.input = input;
    const { minBaseline: lo, maxBaseline: hi } = input;
    const samples: [number, number][] = [];
    for (let b = lo; b <= hi + 1e-9; b += 0.25) samples.push([b, this.err(b)]);
    const peak = Math.max(...samples.map((s) => s[1]));
    const step = niceStep(peak / 4);
    this.yMax = Math.ceil(peak / step) * step;

    const parts: string[] = [];
    // Recessive horizontal gridlines and y labels.
    for (let v = 0; v <= this.yMax + 1e-9; v += step) {
      parts.push(
        `<line x1="${M.left}" x2="${W - M.right}" y1="${this.y(v)}" y2="${this.y(v)}" class="grid"/>`,
        `<text x="${M.left - 8}" y="${this.y(v) + 4}" text-anchor="end" class="axis">${fmtTick(v)}</text>`,
      );
    }
    for (let b = Math.ceil(lo / 5) * 5; b <= hi; b += 5) {
      parts.push(`<text x="${this.x(b)}" y="${H - M.bottom + 18}" text-anchor="middle" class="axis">${b}</text>`);
    }
    parts.push(
      `<text x="${(M.left + W - M.right) / 2}" y="${H - 4}" text-anchor="middle" class="axis-title">distance from the plumb line (ft)</text>`,
      `<text x="12" y="${M.top + (H - M.top - M.bottom) / 2}" text-anchor="middle" class="axis-title" transform="rotate(-90 12 ${M.top + (H - M.top - M.bottom) / 2})">± inches</text>`,
    );

    const d = samples.map(([b, e], i) => `${i ? 'L' : 'M'}${this.x(b).toFixed(1)} ${this.y(e).toFixed(1)}`).join(' ');
    parts.push(`<path d="${d}" class="series"/>`);

    // The best place to stand: θ = 45°.
    const best = bestBaseline(input.eye, input.height);
    if (best >= lo && best <= hi) {
      const eb = this.err(best);
      parts.push(
        `<line x1="${this.x(best)}" x2="${this.x(best)}" y1="${this.y(eb) + 6}" y2="${H - M.bottom}" class="best-rule"/>`,
        `<circle cx="${this.x(best)}" cy="${this.y(eb)}" r="4" class="best-dot"/>`,
        `<text x="${this.x(best) + 6}" y="${H - M.bottom - 6}" class="annot">best: 45°</text>`,
      );
    }

    // You are here.
    const yb = this.err(input.baseline);
    parts.push(
      `<circle cx="${this.x(input.baseline)}" cy="${this.y(yb)}" r="5" class="you-dot"/>`,
      `<text x="${this.x(input.baseline) + 9}" y="${this.y(yb) - 9}" class="annot strong">you: ±${inches(yb / 12)}</text>`,
    );

    parts.push('<g class="hover-layer"></g>');
    this.svg.innerHTML = parts.join('');
    this.svg.setAttribute(
      'aria-label',
      `Height uncertainty against distance. Standing ${input.baseline} ft away it is plus or minus ${yb.toFixed(1)} inches; least at ${best} ft, where the angle is 45 degrees.`,
    );

    // Table view of the same numbers.
    const rows: string[] = [];
    for (let b = Math.ceil(lo / 5) * 5; b <= hi; b += 5) {
      rows.push(
        `<tr><td>${b} ft</td><td>${formatAngle(angleTo(b, input.eye, input.height))}</td><td>±${inches(this.err(b) / 12)}</td></tr>`,
      );
    }
    this.tableBody.innerHTML = rows.join('');
  }

  private baselineAt(ev: PointerEvent | MouseEvent): number | null {
    const i = this.input;
    const m = this.svg.getScreenCTM();
    if (!i || !m) return null;
    const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
    if (p.x < M.left - 10 || p.x > W - M.right + 10) return null;
    const b = i.minBaseline + ((p.x - M.left) / (W - M.left - M.right)) * (i.maxBaseline - i.minBaseline);
    return Math.min(i.maxBaseline, Math.max(i.minBaseline, Math.round(b * 2) / 2));
  }

  private hover(ev: PointerEvent) {
    const b = this.baselineAt(ev);
    const i = this.input;
    const layer = this.svg.querySelector('.hover-layer');
    if (b === null || !i || !layer) return this.clearHover();
    const e = this.err(b);
    const x = this.x(b);
    layer.innerHTML =
      `<line x1="${x}" x2="${x}" y1="${M.top}" y2="${H - M.bottom}" class="crosshair"/>` +
      `<circle cx="${x}" cy="${this.y(e)}" r="4" class="hover-dot"/>`;
    this.tip.hidden = false;
    this.tip.innerHTML = `<b>${b} ft</b> away · sight at ${formatAngle(angleTo(b, i.eye, i.height))}<br>±${inches(e / 12)} on the height<br><span>click to stand here</span>`;
    const box = this.svg.getBoundingClientRect();
    const left = (x / W) * box.width;
    this.tip.style.left = `${Math.min(box.width - 170, Math.max(0, left + 12))}px`;
    this.tip.style.top = `${(this.y(e) / H) * box.height - 70}px`;
  }

  private clearHover() {
    const layer = this.svg.querySelector('.hover-layer');
    if (layer) layer.innerHTML = '';
    this.tip.hidden = true;
  }
}

function niceStep(raw: number): number {
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}

function fmtTick(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(v < 1 ? 2 : 1).replace(/0+$/, '');
}
