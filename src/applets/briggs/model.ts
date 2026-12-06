/**
 * Henry Briggs' way to a logarithm, with nothing but square roots.
 *
 * Take the square root of x, then the root of that, and so on: after n roots
 * you have x^(1/2ⁿ), which creeps down toward 1. Do the same to 10. Close to 1,
 * every number behaves like a straight line, so the two small excesses over 1
 * stand in the same ratio as the logarithms:
 *
 *     log x ≈ (x^(1/2ⁿ) − 1) / (10^(1/2ⁿ) − 1)
 *
 * The catch is that every root is written down to a fixed number of digits. Each
 * root takes a digit's worth of precision off the excess, so too many roots and
 * rounding eats the answer; too few and the straight line hasn't taken over.
 *
 * Arithmetic here is exact decimal: big integers scaled by 10^D, where D is the
 * number of digits kept after the point.
 */

const TEN = 10n;

export const pow10 = (d: number) => TEN ** BigInt(d);

/** Integer square root, rounded to nearest. */
export function isqrtRound(n: bigint): bigint {
  if (n < 0n) throw new RangeError('negative');
  if (n < 2n) return n;
  // Newton's method from an over-estimate.
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2));
  for (;;) {
    const y = (x + n / x) >> 1n;
    if (y >= x) break;
    x = y;
  }
  // x is floor(sqrt(n)); round: (x + ½)² = x² + x + ¼.
  return n - x * x > x ? x + 1n : x;
}

/** A decimal string such as "2" or "3.1416" as an integer scaled by 10^D. */
export function toFixedInt(s: string, D: number): bigint {
  const [whole = '0', frac = ''] = s.trim().split('.');
  const f = (frac + '0'.repeat(D + 1)).slice(0, D + 1);
  const n = BigInt(whole + f);
  // Round on the extra digit.
  return (n + 5n) / TEN;
}

/** Back to a decimal string with all D digits shown. */
export function fixedToString(n: bigint, D: number): string {
  const s = n.toString().padStart(D + 1, '0');
  return D === 0 ? s : `${s.slice(0, -D)}.${s.slice(-D)}`;
}

/** √ of a fixed-point number, rounded to D digits after the point. */
export function sqrtFixed(n: bigint, D: number): bigint {
  return isqrtRound(n * pow10(D));
}

export interface Halving {
  n: number;
  /** x^(1/2ⁿ) and 10^(1/2ⁿ), as written down to D places. */
  root: bigint;
  rootTen: bigint;
  /** The excesses over 1. */
  delta: bigint;
  epsilon: bigint;
  /** delta / epsilon: the estimate of log x. NaN once the excess of 10 has rounded away. */
  estimate: number;
}

/**
 * Take n = 0, 1, 2, … maxN square roots of x and of 10, keeping `digits`
 * significant figures (the roots are all between 1 and 10, so that's
 * digits − 1 places after the point).
 */
export function briggs(x: string, digits: number, maxN: number): Halving[] {
  const D = digits - 1;
  const one = pow10(D);
  let r = toFixedInt(x, D);
  let t = toFixedInt('10', D);
  const out: Halving[] = [];
  for (let n = 0; n <= maxN; n++) {
    const delta = r - one;
    const epsilon = t - one;
    out.push({ n, root: r, rootTen: t, delta, epsilon, estimate: epsilon > 0n ? ratio(delta, epsilon) : NaN });
    r = sqrtFixed(r, D);
    t = sqrtFixed(t, D);
  }
  return out;
}

/** a / b to double precision, even when both are far beyond 2^53. */
function ratio(a: bigint, b: bigint): number {
  const shift = Math.max(0, b.toString().length - 17);
  const s = pow10(shift);
  return Number(a / s) / Number(b / s);
}

export interface ErrorParts {
  /** estimate − log10 x. */
  total: number;
  /** What the straight-line step alone costs, with roots kept to 60 places. */
  straight: number;
  /** What writing each root to `digits` figures costs. */
  rounding: number;
}

const EXACT_DIGITS = 60;
const exactCache = new Map<string, Halving[]>();

/** The same halvings done to 60 figures: what the method gives when rounding doesn't matter. */
export function exactRun(x: string, maxN: number): Halving[] {
  const key = `${x}|${maxN}`;
  let run = exactCache.get(key);
  if (!run) {
    run = briggs(x, EXACT_DIGITS, maxN);
    exactCache.set(key, run);
  }
  return run;
}

export function errorParts(x: string, run: Halving[]): ErrorParts[] {
  const truth = Math.log10(Number(x));
  const ex = exactRun(x, run.length - 1);
  return run.map((h, i) => {
    const straight = ex[i]!.estimate - truth;
    const total = h.estimate - truth;
    return { total, straight, rounding: total - straight };
  });
}

/** The halving count with the smallest total error, and that error. */
export function bestHalving(x: string, digits: number, maxN = 80): { n: number; error: number } {
  const run = briggs(x, digits, maxN);
  const parts = errorParts(x, run);
  let best = { n: 0, error: Infinity };
  parts.forEach((p, n) => {
    if (Number.isFinite(p.total) && Math.abs(p.total) < best.error) best = { n, error: Math.abs(p.total) };
  });
  return best;
}

/** How many leading characters two decimal readings share: the digits that have settled. */
export function settled(a: string, b: string): number {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
}

/** The estimate as the book would print it: five figures, in units. */
export function toUnits(estimate: number): number {
  return Math.round(estimate * 1e5);
}

// ------------------------------------------------------------------ a whole row

export interface Cell {
  /** The argument, e.g. "2.003". */
  x: string;
  /** Your five figures, in units of the fifth. */
  yours: number;
  estimate: number;
}

/**
 * One printed row of the table, rows 100–999: the logs of r.00 to r.09 (as
 * r/100 + c/1000), each found by n halvings at the given digits.
 */
export function buildRow(row: number, digits: number, n: number): Cell[] {
  return Array.from({ length: 10 }, (_, c) => {
    const x = `${Math.floor(row / 100)}.${String(row % 100).padStart(2, '0')}${c}`;
    const run = briggs(x, digits, n);
    const estimate = run[n]!.estimate;
    return { x, yours: Number.isFinite(estimate) ? toUnits(estimate) : NaN, estimate };
  });
}
