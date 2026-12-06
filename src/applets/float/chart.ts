/**
 * Two charts for the bridge applet.
 *
 * DriftChart: how far the running total has wandered from n × the number typed,
 * on a plain scale, as the column is added up. With compensated summation on,
 * the plain run is drawn faintly behind it and a legend names both.
 *
 * SlopeChart: how far the slope is off, against the step h, both on log scales.
 * The step shrinks to the right. The V is the same shape as Briggs': straight-line
 * error on the left, rounding on the right.
 */
import { sci, sup } from '../../ui/format';
import type { DriftPoint, SlopeParts } from './model';

/** Plain for everyday sizes, scientific for the tiny and the huge. */
export const amount = (v: number) =>
  v === 0 ? '0' : Math.abs(v) >= 1 && Math.abs(v) < 1e7 ? v.toLocaleString('en-US', { maximumFractionDigits: 3 }).replace('-', '−') : sci(v, Math.abs(v) < 1 ? 2 : 1);

const fmtN = (n: number) => (n === 0 ? '0' : n >= 1e6 ? `${n / 1e6}M` : n >= 1e3 ? `${n / 1e3}k` : String(n));

/** A round step for about `ticks` intervals across `span`. */
function niceStep(span: number, ticks = 4): number {
  const raw = span / ticks;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}

abstract class Chart<T> {
  protected readonly svg: SVGSVGElement;
  protected readonly tip: HTMLDivElement;
  protected W = 600;
  protected input: T | null = null;

  constructor(
    host: HTMLElement,
    protected readonly tableHost: HTMLElement,
    label: string,
    protected readonly H: number,
  ) {
    host.classList.add('chart');
    host.innerHTML = `<svg role="img" aria-label="${label}"></svg><div class="chart-tip" hidden></div>`;
    this.svg = host.querySelector('svg')!;
    this.tip = host.querySelector('.chart-tip')!;
    this.svg.addEventListener('pointermove', (ev) => this.hover(ev));
    this.svg.addEventListener('pointerleave', () => this.clear());
    new ResizeObserver(() => this.draw()).observe(host);
  }

  set(input: T) {
    this.input = input;
    this.draw();
    this.renderTable();
  }

  protected size() {
    this.W = Math.max(280, Math.round(this.svg.getBoundingClientRect().width || 600));
    this.svg.setAttribute('viewBox', `0 0 ${this.W} ${this.H}`);
  }

  protected svgX(ev: PointerEvent): number | null {
    const m = this.svg.getScreenCTM();
    return m ? new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse()).x : null;
  }

  protected place(xx: number, top: number) {
    const box = this.svg.getBoundingClientRect();
    const sx = box.width / this.W;
    const left = xx * sx + 14;
    this.tip.style.left = `${left + 190 > box.width ? xx * sx - 196 : left}px`;
    this.tip.style.top = `${top}px`;
  }

  protected clear() {
    this.svg.querySelector('.hover-layer')?.replaceChildren();
    this.tip.hidden = true;
  }

  protected abstract draw(): void;
  protected abstract hover(ev: PointerEvent): void;
  protected abstract renderTable(): void;
}

// ------------------------------------------------------------------ the drift

export interface DriftInput {
  plain: DriftPoint[];
  /** The compensated run, if switched on. */
  carried: DriftPoint[] | null;
  /** How many points to show (for the run animation). */
  upto: number;
}

const DM = { top: 28, right: 16, bottom: 34, left: 64 };

export class DriftChart extends Chart<DriftInput> {
  private lo = -1;
  private hi = 1;
  private maxN = 1;

  constructor(host: HTMLElement, tableHost: HTMLElement) {
    super(host, tableHost, 'How far the running total has drifted from the true total', 240);
  }

  private x = (n: number) => DM.left + (n / this.maxN) * (this.W - DM.left - DM.right);
  private y = (e: number) => DM.top + ((this.hi - e) / (this.hi - this.lo)) * (this.H - DM.top - DM.bottom);

  protected draw() {
    if (!this.input) return;
    this.size();
    const { plain, carried, upto } = this.input;
    this.maxN = plain.at(-1)!.n;
    const shown = plain.slice(0, upto + 1);
    const all = [...plain, ...(carried ?? [])].map((p) => p.error);
    let lo = Math.min(0, ...all);
    let hi = Math.max(0, ...all);
    if (hi - lo === 0) {
      lo = -1;
      hi = 1;
    }
    const pad = (hi - lo) * 0.08;
    const step = niceStep(hi - lo + 2 * pad);
    this.lo = Math.floor((lo - pad) / step) * step;
    this.hi = Math.ceil((hi + pad) / step) * step;
    const { x, y } = this;
    const out: string[] = [];
    for (let v = this.lo; v <= this.hi + step / 2; v += step) {
      const yy = y(v);
      const zero = Math.abs(v) < step / 2;
      out.push(`<line class="${zero ? 'zero' : 'grid'}" x1="${DM.left}" x2="${this.W - DM.right}" y1="${yy}" y2="${yy}"/>`);
      out.push(`<text class="axis" x="${DM.left - 6}" y="${yy + 4}" text-anchor="end">${zero ? '0' : Math.abs(v) >= 1 ? amount(v) : sci(v, 0)}</text>`);
    }
    for (let i = 0; i <= 4; i++) {
      const n = (this.maxN * i) / 4;
      out.push(`<text class="axis" x="${x(n)}" y="${this.H - DM.bottom + 16}" text-anchor="middle">${fmtN(n)}</text>`);
    }
    out.push(`<text class="axis-title" x="${DM.left}" y="${this.H - 4}">numbers added</text>`);
    out.push(`<text class="axis-title" x="${DM.left - 58}" y="${DM.top - 14}">total − true total</text>`);
    const path = (pts: DriftPoint[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.n).toFixed(1)},${y(p.error).toFixed(1)}`).join('');
    if (carried) {
      out.push(`<path class="drift faint" d="${path(plain)}"/>`);
      out.push(`<path class="drift" d="${path(carried.slice(0, upto + 1))}"/>`);
    } else {
      out.push(`<path class="drift" d="${path(shown)}"/>`);
      const last = shown.at(-1)!;
      out.push(`<circle class="pt" cx="${x(last.n)}" cy="${y(last.error)}" r="4"/>`);
    }
    out.push(`<g class="hover-layer"></g>`);
    this.svg.innerHTML = out.join('');
  }

  protected hover(ev: PointerEvent) {
    if (!this.input) return;
    const px = this.svgX(ev);
    if (px === null) return;
    const { plain, carried, upto } = this.input;
    const i = Math.max(0, Math.min(upto, Math.round(((px - DM.left) / (this.W - DM.left - DM.right)) * (plain.length - 1))));
    const p = plain[i]!;
    const c = carried?.[i];
    const xx = this.x(p.n);
    this.svg.querySelector('.hover-layer')!.innerHTML =
      `<line class="crosshair" x1="${xx}" x2="${xx}" y1="${DM.top}" y2="${this.H - DM.bottom}"/>` +
      `<circle class="hover-dot" cx="${xx}" cy="${this.y((c ?? p).error)}" r="5"/>`;
    this.tip.hidden = false;
    this.tip.innerHTML =
      `<b>${p.n.toLocaleString('en-US')} added</b><br>total ${p.total.toLocaleString('en-US', { maximumFractionDigits: 10 })}<br>off by ${amount(p.error)}` +
      (c ? `<br><span>carrying the change: off by ${amount(c.error)}</span>` : '');
    this.place(xx, DM.top);
  }

  protected renderTable() {
    const { plain, carried, upto } = this.input!;
    const every = Math.max(1, Math.floor(plain.length / 20));
    const rows = plain
      .slice(0, upto + 1)
      .filter((_, i) => i % every === 0 || i === upto)
      .map((p) => {
        const c = carried?.[plain.indexOf(p)];
        return `<tr><td>${p.n.toLocaleString('en-US')}</td><td>${p.total.toLocaleString('en-US', { maximumFractionDigits: 10 })}</td><td>${p.error.toExponential(2)}</td>${carried ? `<td>${c ? c.error.toExponential(2) : ''}</td>` : ''}</tr>`;
      })
      .join('');
    this.tableHost.innerHTML = `<summary>Show as a table</summary><table class="data-table"><thead><tr><th>Added</th><th>Total</th><th>Off by</th>${carried ? '<th>Carrying the change</th>' : ''}</tr></thead><tbody>${rows}</tbody></table>`;
  }
}

// ------------------------------------------------------------------ the slope

export interface SlopeInput {
  run: SlopeParts[];
  /** Indexes into run that have been tried. */
  tried: number[];
  current: number;
  /** Show the whole curve. */
  whole: boolean;
}

const SM = { top: 22, right: 16, bottom: 34, left: 54 };
const Y_HI = 0;
const Y_LO = -12;
const X_LO = -16;

export class SlopeChart extends Chart<SlopeInput> {
  constructor(host: HTMLElement, tableHost: HTMLElement) {
    super(host, tableHost, 'Error in the slope against the size of the step', 250);
  }

  /** log10 h = 0 on the left, −16 on the right: the step shrinks as you read. */
  private x = (p: number) => SM.left + (p / X_LO) * (this.W - SM.left - SM.right);
  private y = (e: number) => {
    const l = Math.max(Y_LO, Math.min(Y_HI, Math.log10(Math.max(Math.abs(e), 1e-300))));
    return SM.top + ((Y_HI - l) / (Y_HI - Y_LO)) * (this.H - SM.top - SM.bottom);
  };
  private lx = (i: number) => this.x(Math.log10(this.input!.run[i]!.h));

  protected draw() {
    if (!this.input) return;
    this.size();
    const { run, tried, current, whole } = this.input;
    const { x, y } = this;
    const out: string[] = [];
    for (let p = Y_HI; p >= Y_LO; p -= 2) {
      const yy = y(10 ** p);
      out.push(`<line class="grid" x1="${SM.left}" x2="${this.W - SM.right}" y1="${yy}" y2="${yy}"/>`);
      out.push(`<text class="axis" x="${SM.left - 6}" y="${yy + 4}" text-anchor="end">10${sup(p)}</text>`);
    }
    const every = this.W < 480 ? 4 : 2;
    for (let p = 0; p >= X_LO; p -= every) {
      out.push(`<text class="axis" x="${x(p)}" y="${this.H - SM.bottom + 16}" text-anchor="middle">10${sup(p)}</text>`);
    }
    out.push(`<text class="axis-title" x="${SM.left}" y="${this.H - 4}">step h, shrinking →</text>`);
    out.push(`<text class="axis-title" x="${SM.left - 48}" y="${SM.top - 10}">how far off (log scale)</text>`);
    if (whole) {
      const d = run.map((s, i) => `${i ? 'L' : 'M'}${this.lx(i).toFixed(1)},${y(s.total).toFixed(1)}`).join('');
      out.push(`<path class="slope-curve" d="${d}"/>`);
    }
    for (const i of tried) {
      if (i === current) continue;
      out.push(`<circle class="pt tried" cx="${this.lx(i).toFixed(1)}" cy="${y(run[i]!.total).toFixed(1)}" r="3.5"/>`);
    }
    out.push(`<circle class="pt" cx="${this.lx(current).toFixed(1)}" cy="${y(run[current]!.total).toFixed(1)}" r="5.5"/>`);
    out.push(`<g class="hover-layer"></g>`);
    this.svg.innerHTML = out.join('');
  }

  protected hover(ev: PointerEvent) {
    if (!this.input) return;
    const px = this.svgX(ev);
    if (px === null) return;
    const { run, tried, whole } = this.input;
    const p = ((px - SM.left) / (this.W - SM.left - SM.right)) * X_LO;
    const pool = whole ? run.map((_, i) => i) : tried;
    if (!pool.length) return;
    const i = pool.reduce((a, b) => (Math.abs(Math.log10(run[b]!.h) - p) < Math.abs(Math.log10(run[a]!.h) - p) ? b : a));
    const s = run[i]!;
    const xx = this.lx(i);
    this.svg.querySelector('.hover-layer')!.innerHTML =
      `<line class="crosshair" x1="${xx}" x2="${xx}" y1="${SM.top}" y2="${this.H - SM.bottom}"/>` +
      `<circle class="hover-dot" cx="${xx}" cy="${this.y(s.total)}" r="5"/>`;
    this.tip.hidden = false;
    this.tip.innerHTML = `<b>h = ${sci(s.h, 1)}</b><br>slope ≈ ${s.estimate.toPrecision(10)}<br>off by ${sci(s.total)}<br><span>straight-line step ${sci(s.straight)}<br>rounding ${sci(s.rounding)}</span>`;
    this.place(xx, SM.top);
  }

  protected renderTable() {
    const { run, tried, whole } = this.input!;
    const idx = whole ? run.map((_, i) => i) : [...tried].sort((a, b) => a - b);
    const rows = idx
      .map((i) => {
        const s = run[i]!;
        return `<tr><td>${s.h.toExponential(1)}</td><td>${s.estimate.toPrecision(10)}</td><td>${s.total.toExponential(1)}</td><td>${s.straight.toExponential(1)}</td><td>${s.rounding.toExponential(1)}</td></tr>`;
      })
      .join('');
    this.tableHost.innerHTML = `<summary>Show as a table</summary><table class="data-table"><thead><tr><th>Step h</th><th>Slope</th><th>Off by</th><th>Straight line</th><th>Rounding</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
}
