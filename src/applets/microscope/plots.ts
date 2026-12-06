/**
 * The microscope's three plots, drawn at their real pixel width:
 *   CurvePlot   – the true curve and the book's straight line, at any zoom.
 *   GapPlot     – straight line minus curve across one step, in units of the last figure.
 *   FailurePlot – the worst interpolation error in every row of the table, log scale.
 */
import type { PrintedTable } from '../../engine/table';
import { chordAt, gapAt, type Step } from './model';

const COLORS = {
  truth: 'var(--lens)',
  chord: 'var(--rim)',
  book: 'var(--book)',
  rowAvg: 'var(--row-avg)',
};

// ------------------------------------------------------------------ shared bits

abstract class Plot {
  protected readonly svg: SVGSVGElement;
  protected readonly tip: HTMLDivElement;
  protected W = 600;

  constructor(
    host: HTMLElement,
    protected readonly H: number,
    label: string,
  ) {
    host.classList.add('chart');
    host.innerHTML = `<svg role="img" aria-label="${label}"></svg><div class="chart-tip" hidden></div>`;
    this.svg = host.querySelector('svg')!;
    this.tip = host.querySelector('.chart-tip')!;
    this.svg.addEventListener('pointermove', (ev) => this.onHover(this.localX(ev), ev));
    this.svg.addEventListener('pointerleave', () => this.clearHover());
  }

  /** Match the drawing to the element's real width so text stays true size. */
  protected measure() {
    this.W = Math.max(280, Math.round(this.svg.getBoundingClientRect().width || 600));
    this.svg.setAttribute('viewBox', `0 0 ${this.W} ${this.H}`);
  }

  protected localX(ev: PointerEvent): number {
    const m = this.svg.getScreenCTM();
    return m ? new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse()).x : 0;
  }

  protected showTip(html: string, x: number, y: number) {
    this.tip.hidden = false;
    this.tip.innerHTML = html;
    const box = this.svg.getBoundingClientRect();
    const sx = box.width / this.W;
    const left = x * sx + 14;
    this.tip.style.left = `${left + 190 > box.width ? x * sx - 200 : left}px`;
    this.tip.style.top = `${Math.max(0, y * sx - 60)}px`;
  }

  protected clearHover() {
    this.svg.querySelector('.hover-layer')?.replaceChildren();
    this.tip.hidden = true;
  }

  protected abstract onHover(x: number, ev: PointerEvent): void;
}

function niceStep(raw: number): number {
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}

/** Tick spacing along a table's argument, in sub-steps, aiming for about `target` ticks. */
function argTickStep(table: PrintedTable, span: number, target: number): number {
  const raw = span / target;
  if (table.spec.subdivisions === 6) {
    const minutes = [1, 2, 3, 6, 12, 30, 60, 120, 300, 600, 900, 1800];
    return minutes.find((m) => m >= raw) ?? 1800;
  }
  return Math.max(1, niceStep(raw));
}

function argTickLabel(table: PrintedTable, n: number, step: number): string {
  if (table.spec.subdivisions === 6) {
    return step % 60 === 0 ? `${n / 60}°` : table.spec.formatArgument(n);
  }
  const decimals = Math.max(0, Math.min(4, 4 - Math.floor(Math.log10(step))));
  return (1 + n / 1e4).toFixed(decimals);
}

function valueLabel(v: number, step: number): string {
  const decimals = Math.max(0, Math.min(7, -Math.floor(Math.log10(step))));
  const s = v.toFixed(decimals);
  return s.startsWith('-') ? `−${s.slice(1)}` : s;
}

const signed = (u: number, places = 1) => {
  const r = Number(u.toFixed(places));
  return r === 0 ? '0' : `${r > 0 ? '+' : '−'}${Math.abs(r).toFixed(places)}`;
};

// ------------------------------------------------------------------ the curve

export interface CurveInput {
  step: Step;
  /** Window along the argument, in sub-steps. */
  from: number;
  to: number;
}

const CM = { top: 14, right: 16, bottom: 30, left: 64 };

export class CurvePlot extends Plot {
  private input: CurveInput | null = null;
  private yLo = 0;
  private yHi = 1;

  constructor(host: HTMLElement) {
    super(host, 300, 'The true curve and the straight line the book draws between two printed entries');
  }

  private x = (n: number) => CM.left + ((n - this.input!.from) / (this.input!.to - this.input!.from)) * (this.W - CM.left - CM.right);
  private y = (v: number) => CM.top + (1 - (v - this.yLo) / (this.yHi - this.yLo)) * (this.H - CM.top - CM.bottom);
  private nAt = (px: number) => this.input!.from + ((px - CM.left) / (this.W - CM.left - CM.right)) * (this.input!.to - this.input!.from);

  /** How far the curve strays from the straight line joining the window's ends, as a share of the window's height. */
  bend(): number {
    const i = this.input;
    if (!i) return 0;
    const f = i.step.table.spec.f;
    const a = f(i.from);
    const b = f(i.to);
    let worst = 0;
    for (let s = 1; s < 100; s++) {
      const t = s / 100;
      worst = Math.max(worst, Math.abs(a + (b - a) * t - f(i.from + (i.to - i.from) * t)));
    }
    return worst / (this.yHi - this.yLo || 1);
  }

  update(input: CurveInput) {
    this.input = input;
    this.measure();
    const { step, from, to } = input;
    const { table, trace } = step;
    const spec = table.spec;
    const scale = spec.scale;
    const S = spec.subdivisions;

    // Sample the true curve.
    const N = Math.min(400, this.W);
    const pts: [number, number][] = [];
    for (let i = 0; i <= N; i++) {
      const n = from + ((to - from) * i) / N;
      pts.push([n, spec.f(n)]);
    }
    const ys = pts.map((p) => p[1]).filter(Number.isFinite);
    let lo = Math.min(...ys, trace.result / scale);
    let hi = Math.max(...ys, trace.result / scale);
    // Very steep tangents: keep the axis readable.
    hi = Math.min(hi, lo + 1e4);
    const pad = (hi - lo) * 0.08 || Math.abs(hi) * 1e-6 || 1e-6;
    lo -= pad;
    hi += pad;
    this.yLo = lo;
    this.yHi = hi;

    const out: string[] = [];
    // Gridlines and y labels.
    const yStep = niceStep((hi - lo) / 4);
    for (let v = Math.ceil(lo / yStep) * yStep; v <= hi; v += yStep) {
      out.push(
        `<line x1="${CM.left}" x2="${this.W - CM.right}" y1="${this.y(v)}" y2="${this.y(v)}" class="grid"/>`,
        `<text x="${CM.left - 8}" y="${this.y(v) + 4}" text-anchor="end" class="axis">${valueLabel(v, yStep)}</text>`,
      );
    }
    // x labels along the argument.
    const xStep = argTickStep(table, to - from, Math.max(3, Math.floor(this.W / 110)));
    for (let n = Math.ceil(from / xStep) * xStep; n <= to + 1e-9; n += xStep) {
      out.push(`<text x="${this.x(n)}" y="${this.H - 10}" text-anchor="middle" class="axis">${argTickLabel(table, n, xStep)}</text>`);
    }

    out.push(`<clipPath id="curve-clip"><rect x="${CM.left}" y="${CM.top}" width="${this.W - CM.left - CM.right}" height="${this.H - CM.top - CM.bottom}"/></clipPath>`);
    out.push('<g clip-path="url(#curve-clip)">');

    // The straight line through the two printed entries, carried across the whole window (faint)...
    const lineAt = (n: number) => chordAt(step, n - trace.cellN) / scale;
    out.push(
      `<line x1="${this.x(from)}" y1="${this.y(lineAt(from))}" x2="${this.x(to)}" y2="${this.y(lineAt(to))}" stroke="${COLORS.chord}" stroke-width="1.5" stroke-dasharray="5 5" opacity="0.55"/>`,
    );

    // ...the true curve...
    const d = pts
      .filter((p) => Number.isFinite(p[1]))
      .map(([n, v], i) => `${i ? 'L' : 'M'}${this.x(n).toFixed(1)} ${this.y(Math.min(v, hi + (hi - lo))).toFixed(1)}`)
      .join(' ');
    out.push(`<path d="${d}" fill="none" stroke="${COLORS.truth}" stroke-width="2" stroke-linejoin="round"/>`);

    // ...and the step the book actually interpolates across, solid.
    out.push(
      `<line x1="${this.x(trace.cellN)}" y1="${this.y(step.here / scale)}" x2="${this.x(trace.cellN + S)}" y2="${this.y(step.next / scale)}" stroke="${COLORS.chord}" stroke-width="2.5" stroke-linecap="round"/>`,
    );

    // Printed entries, where they are far enough apart to see.
    const pxPerStep = (S / (to - from)) * (this.W - CM.left - CM.right);
    if (pxPerStep >= 8) {
      const first = Math.max(0, Math.ceil(from / S));
      const last = Math.min(table.rowCount * spec.columns, Math.floor(to / S));
      for (let i = first; i <= last; i++) {
        const v = Math.round(spec.f(i * S) * scale) / scale;
        out.push(`<circle cx="${this.x(i * S)}" cy="${this.y(v)}" r="3" class="printed-dot"/>`);
      }
    }
    out.push('</g>');

    // The argument: book's answer and the truth.
    const xn = this.x(trace.n);
    out.push(
      `<line x1="${xn}" x2="${xn}" y1="${CM.top}" y2="${this.H - CM.bottom}" class="arg-rule"/>`,
      `<circle cx="${xn}" cy="${this.y(trace.exact / scale)}" r="5" fill="${COLORS.truth}" class="ringed"/>`,
      `<circle cx="${xn}" cy="${this.y(trace.result / scale)}" r="4" fill="${COLORS.book}" class="ringed"/>`,
    );
    out.push('<g class="hover-layer"></g>');
    this.svg.innerHTML = out.join('');
  }

  protected onHover(px: number) {
    const i = this.input;
    if (!i || px < CM.left || px > this.W - CM.right) return this.clearHover();
    const spec = i.step.table.spec;
    const n = Math.round(this.nAt(px));
    if (n < 0 || n > i.step.table.maxN) return this.clearHover();
    const truth = spec.f(n);
    const line = chordAt(i.step, n - i.step.trace.cellN) / spec.scale;
    const x = this.x(n);
    this.svg.querySelector('.hover-layer')!.innerHTML =
      `<line x1="${x}" x2="${x}" y1="${CM.top}" y2="${this.H - CM.bottom}" class="crosshair"/>` +
      `<circle cx="${x}" cy="${this.y(truth)}" r="4" fill="${COLORS.truth}" class="ringed"/>`;
    this.showTip(
      `<b>${spec.formatArgument(n)}</b><br>` +
        `<span class="key" style="--c:${COLORS.truth}"></span>true ${truth.toFixed(8)}<br>` +
        `<span class="key" style="--c:${COLORS.chord}"></span>line ${line.toFixed(8)}<br>` +
        `gap ${signed((line - truth) * spec.scale)} in the fifth figure`,
      x,
      this.y(truth),
    );
  }
}

// ------------------------------------------------------------------ the gap

const GM = { top: 14, right: 16, bottom: 30, left: 44 };

export class GapPlot extends Plot {
  private step: Step | null = null;
  private showRowAvg = false;
  private lim = 1;

  constructor(host: HTMLElement) {
    super(host, 220, 'The gap between the straight line and the curve across one step, in units of the fifth figure');
  }

  private x = (t: number) => GM.left + (t / this.step!.table.spec.subdivisions) * (this.W - GM.left - GM.right);
  private y = (u: number) => GM.top + (1 - (u + this.lim) / (2 * this.lim)) * (this.H - GM.top - GM.bottom);

  bookErrors(): number[] {
    const s = this.step!;
    return s.parts.map((p, k) => s.here + p - s.truth[k]!);
  }

  rowAvgErrors(): number[] {
    const s = this.step!;
    return s.rowParts.map((p, k) => s.here + p - s.truth[k]!);
  }

  update(step: Step, showRowAvg: boolean) {
    this.step = step;
    this.showRowAvg = showRowAvg;
    this.measure();
    const S = step.table.spec.subdivisions;
    const gap: [number, number][] = [];
    for (let i = 0; i <= 120; i++) {
      const t = (i / 120) * S;
      gap.push([t, gapAt(step, t)]);
    }
    const book = this.bookErrors();
    const row = showRowAvg ? this.rowAvgErrors() : [];
    // Scale to the book and the straight line; a row-average point beyond that is pinned to the edge.
    const all = [...gap.map((g) => g[1]), ...book].filter(Number.isFinite).map(Math.abs);
    this.lim = Math.max(1, Math.max(...all) * 1.18);

    const out: string[] = [];
    // Rounding band: five printed figures can't do better than ±½ in the last place.
    out.push(
      `<rect x="${GM.left}" y="${this.y(0.5)}" width="${this.W - GM.left - GM.right}" height="${this.y(-0.5) - this.y(0.5)}" class="band"/>`,
    );
    const yStep = this.lim <= 1.5 ? 0.5 : niceStep(this.lim / 2.5);
    for (let v = -Math.floor(this.lim / yStep) * yStep; v <= this.lim; v += yStep) {
      out.push(
        `<line x1="${GM.left}" x2="${this.W - GM.right}" y1="${this.y(v)}" y2="${this.y(v)}" class="grid"/>`,
        `<text x="${GM.left - 8}" y="${this.y(v) + 4}" text-anchor="end" class="axis">${v === 0 ? '0' : signed(v, yStep < 1 ? 1 : 0)}</text>`,
      );
    }
    for (let k = 0; k <= S; k++) {
      const label = k === S ? 'next' : step.table.spec.meanDiffLabel(k);
      out.push(`<text x="${this.x(k)}" y="${this.H - 10}" text-anchor="middle" class="axis">${k === 0 ? 'entry' : label}</text>`);
    }
    out.push(`<text x="${this.W - GM.right - 4}" y="${this.y(0.5) + 13}" text-anchor="end" class="band-label">±½: rounding to five figures</text>`);

    // The true curve is the zero line here.
    out.push(`<line x1="${GM.left}" x2="${this.W - GM.right}" y1="${this.y(0)}" y2="${this.y(0)}" stroke="${COLORS.truth}" stroke-width="2"/>`);
    // Straight line minus curve.
    const d = gap
      .map(([t, u], i) => `${i ? 'L' : 'M'}${this.x(t).toFixed(1)} ${this.y(Math.max(-this.lim, Math.min(this.lim, u))).toFixed(1)}`)
      .join(' ');
    out.push(`<path d="${d}" fill="none" stroke="${COLORS.chord}" stroke-width="2" stroke-linejoin="round"/>`);

    // What a row-average mean difference would give (hollow), then what the book gives (filled).
    row.forEach((u, k) => {
      if (k === 0 || k === S || !Number.isFinite(u)) return;
      const x = this.x(k);
      if (Math.abs(u) > this.lim) {
        // Off the scale: a hollow arrow at the edge, pointing the way it went.
        const up = u > 0;
        const y = up ? GM.top + 2 : this.H - GM.bottom - 2;
        const d = up ? `M${x} ${y} l-6 10 h12 Z` : `M${x} ${y} l-6 -10 h12 Z`;
        out.push(`<path d="${d}" fill="var(--night)" stroke="${COLORS.rowAvg}" stroke-width="2"/>`);
        out.push(`<text x="${x + 9}" y="${up ? y + 10 : y - 2}" class="annot">${signed(u, 0)}</text>`);
        return;
      }
      out.push(`<circle cx="${x}" cy="${this.y(u)}" r="4.5" fill="var(--night)" stroke="${COLORS.rowAvg}" stroke-width="2"/>`);
    });
    book.forEach((u, k) => {
      if (!Number.isFinite(u)) return;
      const here = k === step.trace.k;
      out.push(`<circle cx="${this.x(k)}" cy="${this.y(Math.max(-this.lim, Math.min(this.lim, u)))}" r="${here ? 6 : 4}" fill="${COLORS.book}" class="ringed"/>`);
    });
    const kNow = step.trace.k;
    const uNow = book[kNow]!;
    // Label above the point, unless that would run into the top edge (and any off-scale arrows there).
    const yDot = this.y(Math.max(-this.lim, Math.min(this.lim, uNow)));
    const yLabel = yDot - 12 < GM.top + 28 ? yDot + 22 : yDot - 12;
    out.push(
      `<text x="${this.x(kNow)}" y="${yLabel}" text-anchor="${kNow === S ? 'end' : kNow === 0 ? 'start' : 'middle'}" class="annot strong">your look-up: ${signed(uNow)}</text>`,
    );
    out.push('<g class="hover-layer"></g>');
    this.svg.innerHTML = out.join('');
  }

  protected onHover(px: number) {
    const s = this.step;
    if (!s || px < GM.left - 10 || px > this.W - GM.right + 10) return this.clearHover();
    const S = s.table.spec.subdivisions;
    const k = Math.max(0, Math.min(S, Math.round(((px - GM.left) / (this.W - GM.left - GM.right)) * S)));
    const x = this.x(k);
    const book = this.bookErrors()[k]!;
    const lines = [
      `<b>${s.table.spec.formatArgument(s.trace.cellN + k)}</b>`,
      `<span class="key dot" style="--c:${COLORS.book}"></span>book's answer ${signed(book)}`,
      `<span class="key" style="--c:${COLORS.chord}"></span>straight line ${signed(gapAt(s, k))}`,
    ];
    if (this.showRowAvg && k > 0 && k < S) {
      lines.push(`<span class="key ring" style="--c:${COLORS.rowAvg}"></span>row average ${signed(this.rowAvgErrors()[k]!)}`);
    }
    this.svg.querySelector('.hover-layer')!.innerHTML = `<line x1="${x}" x2="${x}" y1="${GM.top}" y2="${this.H - GM.bottom}" class="crosshair"/>`;
    this.showTip(lines.join('<br>'), x, this.y(Math.max(-this.lim, Math.min(this.lim, book))));
  }
}

// ------------------------------------------------------------------ where it fails

const FM = { top: 14, right: 16, bottom: 30, left: 44 };

export interface FailureInput {
  table: PrintedTable;
  own: number[];
  /** Errors had the table used row averages; null when that is the table's own rule. */
  rowAvg: number[] | null;
  currentRow: number;
}

export class FailurePlot extends Plot {
  private input: FailureInput | null = null;
  private decades = 1;

  constructor(
    host: HTMLElement,
    private readonly onPick: (row: number) => void,
  ) {
    super(host, 200, 'Worst interpolation error in each row of the table, on a logarithmic scale');
    this.svg.addEventListener('click', (ev) => {
      const r = this.rowAt(this.localX(ev as PointerEvent));
      if (r !== null) this.onPick(r);
    });
  }

  private x = (r: number) => FM.left + ((r + 0.5) / this.input!.table.rowCount) * (this.W - FM.left - FM.right);
  /** Log scale from ½ unit upward; zero error sits on the floor. */
  private y = (u: number) => {
    const l = Math.log10(Math.max(0.5, u)) - Math.log10(0.5);
    return this.H - FM.bottom - (l / (this.decades + Math.log10(2))) * (this.H - FM.top - FM.bottom);
  };

  private rowAt(px: number): number | null {
    const i = this.input;
    if (!i || px < FM.left || px > this.W - FM.right) return null;
    return Math.max(0, Math.min(i.table.rowCount - 1, Math.floor(((px - FM.left) / (this.W - FM.left - FM.right)) * i.table.rowCount)));
  }

  update(input: FailureInput) {
    this.input = input;
    this.measure();
    const { table, own, rowAvg, currentRow } = input;
    // Past a million units the exact size no longer matters: cap the scale and pin anything higher to the top.
    const CEILING = 1e6;
    const peak = Math.min(CEILING, Math.max(10, ...own.filter(Number.isFinite), ...(rowAvg ?? []).filter(Number.isFinite)));
    this.decades = Math.ceil(Math.log10(peak));

    const out: string[] = [];
    // Decades, plus 2 and 5 when the scale is short enough to have room for them.
    const ticks: number[] = [];
    for (let d = 0; d <= this.decades; d++) {
      ticks.push(10 ** d);
      if (this.decades <= 2 && d < this.decades) ticks.push(2 * 10 ** d, 5 * 10 ** d);
    }
    for (const v of ticks) {
      const label = v >= 1e6 ? `${v / 1e6}M` : v >= 1e3 ? `${v / 1e3}k` : String(v);
      out.push(
        `<line x1="${FM.left}" x2="${this.W - FM.right}" y1="${this.y(v)}" y2="${this.y(v)}" class="grid"/>`,
        `<text x="${FM.left - 8}" y="${this.y(v) + 4}" text-anchor="end" class="axis">${label}</text>`,
      );
    }
    // The line the book must stay under: one unit in the last figure.
    out.push(
      `<line x1="${FM.left}" x2="${this.W - FM.right}" y1="${this.y(1)}" y2="${this.y(1)}" class="limit"/>`,
      `<text x="${FM.left + 6}" y="${this.y(1) - 6}" class="band-label">one unit in the fifth figure</text>`,
    );
    // x labels.
    const n = table.rowCount;
    const every = n === 90 ? 15 : 100;
    for (let r = 0; r < n; r += every) {
      const label = n === 90 ? `${r}°` : ((100 + r) / 100).toFixed(1);
      out.push(`<text x="${this.x(r)}" y="${this.H - 10}" text-anchor="middle" class="axis">${label}</text>`);
    }

    // A step line: each row's worst error is one number for the whole row, so draw it flat across the row.
    const half = (this.W - FM.left - FM.right) / n / 2;
    const path = (vals: number[]) =>
      vals
        .map((u, r) => {
          const y = this.y(Number.isFinite(u) ? Math.min(u, peak) : peak).toFixed(1);
          return `${r ? 'L' : 'M'}${(this.x(r) - half).toFixed(1)} ${y} L${(this.x(r) + half).toFixed(1)} ${y}`;
        })
        .join(' ');
    if (rowAvg) out.push(`<path d="${path(rowAvg)}" fill="none" stroke="${COLORS.rowAvg}" stroke-width="2" stroke-dasharray="6 3"/>`);
    out.push(`<path d="${path(own)}" fill="none" stroke="${COLORS.book}" stroke-width="2"/>`);

    const xc = this.x(currentRow);
    out.push(
      `<line x1="${xc}" x2="${xc}" y1="${FM.top}" y2="${this.H - FM.bottom}" class="arg-rule"/>`,
      `<circle cx="${xc}" cy="${this.y(Math.min(own[currentRow]!, peak))}" r="5" fill="${COLORS.book}" class="ringed"/>`,
    );
    out.push('<g class="hover-layer"></g>');
    this.svg.innerHTML = out.join('');
  }

  protected onHover(px: number) {
    const i = this.input;
    const r = this.rowAt(px);
    if (!i || r === null) return this.clearHover();
    const x = this.x(r);
    const fmt = (u: number) => (u === 0 ? '0' : u >= 1e4 ? u.toExponential(1) : String(u));
    const lines = [
      `<b>row ${i.table.row(r).label}</b>`,
      `<span class="key" style="--c:${COLORS.book}"></span>this table: worst ${fmt(i.own[r]!)}`,
    ];
    if (i.rowAvg) lines.push(`<span class="key dash" style="--c:${COLORS.rowAvg}"></span>row average: worst ${fmt(i.rowAvg[r]!)}`);
    lines.push('<span class="hint">click to go there</span>');
    this.svg.querySelector('.hover-layer')!.innerHTML = `<line x1="${x}" x2="${x}" y1="${FM.top}" y2="${this.H - FM.bottom}" class="crosshair"/>`;
    this.showTip(lines.join('<br>'), x, this.y(Math.min(i.own[r]!, 10 ** this.decades)));
  }
}
