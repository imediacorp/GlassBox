/**
 * The log ruler: numbers placed by their logarithms, so every power of ten is
 * the same width. Each band is one characteristic; where a number sits inside
 * its band is its mantissa. Multiplying is laying rods end to end.
 *
 * Drawn at the element's real pixel width so text stays true size.
 */

export interface RulerTerm {
  text: string;
  /** log10 of the number itself. */
  own: number;
  /** What it adds to the answer's log: power × log. */
  contrib: number;
  op: string;
}

export interface RulerInput {
  terms: RulerTerm[];
  /** Show where each number sits on its own. */
  showOwn: boolean;
  /** Show the rods laid end to end. */
  showChain: boolean;
  /** log10 of the book's answer, once found. */
  answer: number | null;
  answerText: string;
  /** log10 of the learner's estimate. */
  estimate: number | null;
}

const LANE = 30;
const TOP = 46;

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number) => (n < 0 ? '⁻' : '') + String(Math.abs(n)).split('').map((d) => SUP[Number(d)]).join('');

function decadeLabel(k: number): string {
  if (k >= 0 && k <= 6) return (10 ** k).toLocaleString('en-US');
  if (k < 0 && k >= -4) return (10 ** k).toFixed(-k);
  return `10${sup(k)}`;
}

export function rulerHeight(input: RulerInput): number {
  return TOP + (input.terms.length + 2) * LANE + 26;
}

export function renderRuler(w: number, input: RulerInput): string {
  const h = rulerHeight(input);
  const pts = [0, ...(input.showOwn ? input.terms.map((t) => t.own) : [])];
  if (input.estimate !== null) pts.push(input.estimate);
  let sum = 0;
  const partial: number[] = [];
  for (const t of input.terms) {
    sum += t.contrib;
    partial.push(sum);
  }
  if (input.showChain) pts.push(...partial);
  let lo = Math.floor(Math.min(...pts) - 0.05);
  let hi = Math.ceil(Math.max(...pts) + 0.05);
  if (hi - lo < 2) hi = lo + 2;
  // Keep a decade wide enough to read.
  const L = 14;
  const R = 14;
  const span = hi - lo;
  const x = (v: number) => L + ((v - lo) / span) * (w - L - R);
  const perDecade = (w - L - R) / span;
  const every = perDecade < 34 ? 3 : perDecade < 60 ? 2 : 1;
  const out: string[] = [];

  // Bands: one per characteristic.
  for (let k = lo; k < hi; k++) {
    const x0 = x(k);
    const x1 = x(k + 1);
    out.push(`<rect class="band${k % 2 ? ' odd' : ''}" x="${x0.toFixed(1)}" y="${TOP - 18}" width="${(x1 - x0).toFixed(1)}" height="${h - TOP - 8}"/>`);
    if ((k - lo) % every === 0 && perDecade > 22) {
      const label = k < 0 ? `<tspan class="ov">${-k}</tspan>` : String(k);
      out.push(`<text class="band-c" x="${((x0 + x1) / 2).toFixed(1)}" y="${TOP - 5}" text-anchor="middle">${label}</text>`);
    }
    if (perDecade > 40) {
      for (let d = 2; d <= 9; d++) {
        const tx = x(k + Math.log10(d));
        out.push(`<line class="minor" x1="${tx.toFixed(1)}" x2="${tx.toFixed(1)}" y1="${h - 30}" y2="${h - 24}"/>`);
      }
    }
  }
  out.push(`<text class="band-title" x="${L}" y="12">characteristic</text>`);
  for (let k = lo; k <= hi; k++) {
    const tx = x(k);
    out.push(`<line class="decade" x1="${tx.toFixed(1)}" x2="${tx.toFixed(1)}" y1="${TOP - 18}" y2="${h - 22}"/>`);
    if ((k - lo) % every === 0) {
      const anchor = k === lo ? 'start' : k === hi ? 'end' : 'middle';
      out.push(`<text class="tick" x="${tx.toFixed(1)}" y="${h - 8}" text-anchor="${anchor}">${decadeLabel(k)}</text>`);
    }
  }

  const lane = (i: number) => TOP + 8 + i * LANE;
  // Each number on its own: which band, and where in it.
  input.terms.forEach((t, i) => {
    const y = lane(i) + 10;
    if (input.showChain) {
      const a = i === 0 ? 0 : partial[i - 1]!;
      const b = partial[i]!;
      const xa = x(a);
      const xb = x(b);
      const dir = b >= a ? 1 : -1;
      const tip = Math.abs(xb - xa) > 8 ? `marker-end="url(#rod-tip)"` : '';
      out.push(`<line class="rod" x1="${xa.toFixed(1)}" x2="${(xb - dir * 2).toFixed(1)}" y1="${y}" y2="${y}" ${tip}><title>${t.op}: log ${t.contrib >= 0 ? '+' : '−'}${Math.abs(t.contrib).toFixed(5)}</title></line>`);
      const mid = (xa + xb) / 2;
      out.push(`<text class="rod-label" x="${mid.toFixed(1)}" y="${y - 6}" text-anchor="middle">${t.op}</text>`);
      if (i > 0) out.push(`<line class="joint" x1="${xa.toFixed(1)}" x2="${xa.toFixed(1)}" y1="${y - LANE + 10}" y2="${y + 4}"/>`);
    } else if (input.showOwn) {
      const tx = x(t.own);
      out.push(`<circle class="own" cx="${tx.toFixed(1)}" cy="${y}" r="4.5"><title>${t.text}: log ${t.own.toFixed(5)}</title></circle>`);
      const right = tx < w - 90;
      out.push(`<text class="own-label" x="${(tx + (right ? 9 : -9)).toFixed(1)}" y="${y + 4}" text-anchor="${right ? 'start' : 'end'}">${t.text}</text>`);
    }
  });

  const last = lane(input.terms.length) + 10;
  if (input.estimate !== null) {
    const ey = lane(input.terms.length + 1) + 10;
    const ex = x(input.estimate);
    out.push(`<path class="estimate" d="M${ex.toFixed(1)},${ey - 7}l7,7l-7,7l-7,-7z"><title>your estimate</title></path>`);
    const right = ex < w - 110;
    out.push(`<text class="own-label" x="${(ex + (right ? 11 : -11)).toFixed(1)}" y="${ey + 4}" text-anchor="${right ? 'start' : 'end'}">your estimate</text>`);
  }
  if (input.answer !== null) {
    const ax = x(input.answer);
    out.push(`<circle class="answer" cx="${ax.toFixed(1)}" cy="${last}" r="5.5"><title>the book's answer: ${input.answerText}</title></circle>`);
    const right = ax < w - 110;
    out.push(`<text class="answer-label" x="${(ax + (right ? 11 : -11)).toFixed(1)}" y="${last + 4}" text-anchor="${right ? 'start' : 'end'}">${input.answerText}</text>`);
  }

  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="Numbers on a logarithmic ruler: each band is one characteristic">
    <defs><marker id="rod-tip" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1L9,5L0,9z" fill="var(--lens)"/></marker></defs>
    ${out.join('')}</svg>`;
}
