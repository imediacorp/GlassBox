/**
 * Today's Castle Table: a computer's numbers are a printed table too.
 *
 * Castle's book prints five decimal figures. A computer prints a fixed number of
 * binary figures: 24 in single precision, 53 in double. Every number you type is
 * rounded to the nearest entry, every result is rounded again, and the entries
 * are evenly spaced within each power of two, the way the book's are within each
 * power of ten.
 *
 * Three machines, three experiments:
 *   the page:  how a number is stored, and where its figures first go wrong;
 *   the drift: adding it up a million times, the way a spreadsheet totals a column;
 *   the slope: (f(x+h) − f(x)) / h, where too big a step bends and too small a
 *              step cancels. It's the same V as Briggs' square roots.
 */

export type MachineId = 'book' | 'single' | 'double';

export interface Machine {
  id: MachineId;
  name: string;
  /** What it keeps, e.g. "5 decimal figures". */
  keeps: string;
  /** Roughly how many decimal figures that is. */
  figures: number;
  /** Where you meet it. */
  where: string;
  /** Round any double to this machine's nearest entry. */
  round: (v: number) => number;
}

/** Round to `sig` significant decimal figures, half away from zero. */
export function roundSig(v: number, sig: number): number {
  if (v === 0 || !Number.isFinite(v)) return v;
  const e = Math.floor(Math.log10(Math.abs(v)));
  const shift = sig - 1 - e;
  if (shift >= 0) {
    const p = 10 ** shift;
    return Math.sign(v) * (Math.round(Math.abs(v) * p) / p);
  }
  const q = 10 ** -shift;
  return Math.sign(v) * Math.round(Math.abs(v) / q) * q;
}

export const BOOK_FIGURES = 5;

export const MACHINES: readonly Machine[] = [
  {
    id: 'book',
    name: "Castle's book",
    keeps: '5 decimal figures',
    figures: 5,
    where: 'five-figure tables, and every hand calculation done from them',
    round: (v) => roundSig(v, BOOK_FIGURES),
  },
  {
    id: 'single',
    name: 'Single precision',
    keeps: '24 binary figures',
    figures: 7,
    where: 'graphics cards, games, phone sensors, much of machine learning',
    round: Math.fround,
  },
  {
    id: 'double',
    name: 'Double precision',
    keeps: '53 binary figures',
    figures: 16,
    where: 'spreadsheets, JavaScript, Python, most scientific software',
    round: (v) => v,
  },
];

export const machine = (id: MachineId) => MACHINES.find((m) => m.id === id)!;

// ------------------------------------------------------------------ exact decimals

/** value = int / 10^scale, exactly. */
export interface Dec {
  int: bigint;
  scale: number;
}

/** A plain positive decimal such as "0.1" or "94" or "3.14159". */
export const DECIMAL = /^(?=.*[1-9])\d{1,15}(\.\d{1,15})?$/;

export function parseDec(s: string): Dec {
  const [whole = '0', frac = ''] = s.trim().split('.');
  return { int: BigInt(whole + frac), scale: frac.length };
}

const align = (a: Dec, b: Dec): [bigint, bigint, number] => {
  const scale = Math.max(a.scale, b.scale);
  return [a.int * 10n ** BigInt(scale - a.scale), b.int * 10n ** BigInt(scale - b.scale), scale];
};

export function subDec(a: Dec, b: Dec): Dec {
  const [x, y, scale] = align(a, b);
  return { int: x - y, scale };
}

export function mulDec(a: Dec, n: number): Dec {
  return { int: a.int * BigInt(n), scale: a.scale };
}

export function decToString(d: Dec): string {
  const neg = d.int < 0n;
  const s = (neg ? -d.int : d.int).toString().padStart(d.scale + 1, '0');
  let out = d.scale === 0 ? s : `${s.slice(0, -d.scale)}.${s.slice(-d.scale)}`;
  if (out.includes('.')) out = out.replace(/0+$/, '').replace(/\.$/, '');
  return (neg ? '-' : '') + out;
}

/** To the nearest double. */
export const decToNumber = (d: Dec) => Number(`${d.int}e-${d.scale}`);

/** Every decimal figure of a double, exactly. A double is m × 2^e, and 2^-k = 5^k / 10^k. */
export function exactDecimal(v: number): string {
  if (v === 0) return '0';
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, v);
  const bits = view.getBigUint64(0);
  const neg = bits >> 63n === 1n;
  const expBits = Number((bits >> 52n) & 0x7ffn);
  let m = bits & ((1n << 52n) - 1n);
  let e: number;
  if (expBits === 0) e = -1074;
  else {
    m |= 1n << 52n;
    e = expBits - 1075;
  }
  while (m % 2n === 0n && e < 0) {
    m /= 2n;
    e++;
  }
  const d: Dec = e >= 0 ? { int: m << BigInt(e), scale: 0 } : { int: m * 5n ** BigInt(-e), scale: -e };
  return (neg ? '-' : '') + decToString(d);
}

/** Significant figures of a positive decimal string, and the power of ten of the first. */
export function sigFigures(s: string): { digits: string; exp: number } {
  const [whole = '', frac = ''] = s.split('.');
  const all = whole + frac;
  const lead = all.search(/[1-9]/);
  if (lead < 0) return { digits: '0', exp: 0 };
  const digits = all.slice(lead).replace(/0+$/, '') || '0';
  return { digits, exp: whole.length - 1 - lead };
}

/** Round a positive decimal string to `sig` significant figures, exactly. */
export function roundDecString(s: string, sig: number): string {
  const { digits, exp } = sigFigures(s);
  if (digits.length <= sig) return decToString(parseDec(s));
  let head = BigInt(digits.slice(0, sig));
  if (Number(digits[sig]) >= 5) head += 1n;
  // Put the point back: the first figure is worth 10^exp.
  const len = head.toString().length; // may be sig + 1 after a carry
  const scale = len - 1 - (exp + (len - sig));
  return scale >= 0 ? decToString({ int: head, scale }) : decToString({ int: head * 10n ** BigInt(-scale), scale: 0 });
}

// ------------------------------------------------------------------ the page

export interface Stored {
  /** What the machine keeps, as an exact decimal. */
  stored: string;
  value: number;
  /** stored − typed, exactly, as a double. */
  error: number;
  /** The first figure at which the stored value, rounded, stops matching what was typed; null if exact. */
  firstWrong: number | null;
}

export function store(id: MachineId, typed: string): Stored {
  const stored =
    id === 'book' ? roundDecString(typed, BOOK_FIGURES) : exactDecimal(id === 'single' ? Math.fround(Number(typed)) : Number(typed));
  const error = decToNumber(subDec(parseDec(stored), parseDec(typed)));
  return { stored, value: Number(stored), error, firstWrong: firstWrongFigure(typed, stored) };
}

/**
 * The first significant figure at which the stored value, rounded to that many
 * figures, no longer matches what was typed: 3.1415899999999998… still reads
 * 3.14159 to sixteen figures. Null if the machine kept it exactly.
 */
export function firstWrongFigure(typed: string, stored: string): number | null {
  const a = decToString(parseDec(typed));
  const b = decToString(parseDec(stored));
  if (a === b) return null;
  const n = Math.max(sigFigures(a).digits.length, sigFigures(b).digits.length) + 1;
  for (let k = 1; k <= n; k++) if (roundDecString(a, k) !== roundDecString(b, k)) return k;
  return n;
}

export interface Page {
  prev: string;
  next: string;
  /** Spacing between entries here, upward. */
  gap: number;
  /** The stretch with this spacing: [lo, hi). */
  lo: number;
  hi: number;
  /** Entries in that stretch. */
  count: string;
}

/** The entries either side of a stored value, and the page they sit on. */
export function page(id: MachineId, st: Stored): Page {
  const value = st.value;
  if (id === 'book') {
    const { digits, exp } = sigFigures(st.stored);
    const p = exp - BOOK_FIGURES + 1;
    const unit = (k: number): Dec => (k >= 0 ? { int: 10n ** BigInt(k), scale: 0 } : { int: 1n, scale: -k });
    const here = parseDec(st.stored);
    const atPower = digits === '1';
    const add = (a: Dec, b: Dec, sign: 1 | -1) => {
      const [x, y, scale] = align(a, b);
      return decToString({ int: x + BigInt(sign) * y, scale });
    };
    return {
      prev: add(here, unit(atPower ? p - 1 : p), -1),
      next: add(here, unit(p), 1),
      gap: 10 ** p,
      lo: 10 ** exp,
      hi: 10 ** (exp + 1),
      count: '90,000',
    };
  }
  const { up, down } = id === 'double' ? neighbours64(value) : neighbours32(value);
  const lo = 2 ** Math.floor(Math.log2(value));
  const bits = id === 'double' ? 52 : 23;
  return {
    prev: exactDecimal(down),
    next: exactDecimal(up),
    gap: up - value,
    lo,
    hi: lo * 2,
    count: (2n ** BigInt(bits)).toLocaleString('en-US'),
  };
}

function neighbours64(v: number) {
  const f = new Float64Array(1);
  const b = new BigUint64Array(f.buffer);
  f[0] = v;
  const bits = b[0]!;
  b[0] = bits + 1n;
  const up = f[0]!;
  b[0] = bits - 1n;
  return { up, down: f[0]! };
}

function neighbours32(v: number) {
  const f = new Float32Array(1);
  const b = new Uint32Array(f.buffer);
  f[0] = v;
  const bits = b[0]!;
  b[0] = bits + 1;
  const up = f[0]!;
  b[0] = bits - 1;
  return { up, down: f[0]! };
}

// ------------------------------------------------------------------ the drift

export const DRIFT_COUNT = 1_000_000;
const DRIFT_SAMPLES = 400;

export interface DriftPoint {
  n: number;
  total: number;
  /** total − n × typed, exactly enough. */
  error: number;
}

/**
 * Add the machine's copy of `typed` to a running total `count` times, rounding
 * every sum. With `kahan`, carry the change each rounding drops into the next
 * addition (compensated summation), still rounding every step.
 */
export function drift(id: MachineId, typed: string, count = DRIFT_COUNT, kahan = false): DriftPoint[] {
  const r = machine(id).round;
  const x = store(id, typed).value;
  const exact = parseDec(typed);
  const every = Math.max(1, Math.floor(count / DRIFT_SAMPLES));
  const out: DriftPoint[] = [{ n: 0, total: 0, error: 0 }];
  let sum = 0;
  let c = 0;
  for (let n = 1; n <= count; n++) {
    if (kahan) {
      const y = r(x - c);
      const t = r(sum + y);
      c = r(r(t - sum) - y);
      sum = t;
    } else sum = r(sum + x);
    if (n % every === 0 || n === count) {
      // The error is far smaller than the total for good machines, so take the difference exactly.
      const held = id === 'book' ? roundDecString(exactDecimal(sum), BOOK_FIGURES) : exactDecimal(sum);
      const err = decToNumber(subDec(parseDec(held), mulDec(exact, n)));
      out.push({ n, total: sum, error: err });
    }
  }
  return out;
}

// ------------------------------------------------------------------ the slope

/** The slope of log10 at 2: what the book's mean differences approximate in row 200. */
export const SLOPE_X = 2;
export const TRUE_SLOPE = 1 / (SLOPE_X * Math.LN10);

/** Step sizes tried: 10^0 down to 10^-16, four to a decade. */
export const H_EXPONENTS = Array.from({ length: 65 }, (_, i) => -i / 4);

export interface SlopeParts {
  h: number;
  estimate: number;
  /** estimate − true slope. */
  total: number;
  /** What the straight-line step alone costs, in exact arithmetic. */
  straight: number;
  /** What rounding each figure costs. */
  rounding: number;
}

export function slope(id: MachineId, h: number): SlopeParts {
  const r = machine(id).round;
  const hh = r(h);
  const f0 = r(Math.log10(r(SLOPE_X)));
  const f1 = r(Math.log10(r(SLOPE_X + hh)));
  const estimate = r(r(f1 - f0) / hh);
  // (log(x+h) − log x)/h = slope × log1p(u)/u with u = h/x; series when u is small.
  const u = h / SLOPE_X;
  const ratio = u < 1e-3 ? -u / 2 + (u * u) / 3 - (u * u * u) / 4 : Math.log1p(u) / u - 1;
  const straight = TRUE_SLOPE * ratio;
  const total = estimate - TRUE_SLOPE;
  return { h, estimate, total, straight, rounding: total - straight };
}

export function slopeRun(id: MachineId): SlopeParts[] {
  return H_EXPONENTS.map((p) => slope(id, 10 ** p));
}

/** The step with the smallest error. */
export function bestSlope(id: MachineId): SlopeParts {
  return slopeRun(id).reduce((a, b) => (Math.abs(b.total) < Math.abs(a.total) ? b : a));
}

/** How many leading significant figures of an estimate are right. */
export function figuresRight(estimate: number, truth: number): number {
  const rel = Math.abs((estimate - truth) / truth);
  if (rel === 0) return 17;
  return Math.max(0, Math.floor(-Math.log10(2 * rel)));
}
