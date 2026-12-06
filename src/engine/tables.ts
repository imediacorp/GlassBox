/**
 * The tables themselves, laid out the way a five-figure book prints them.
 *
 * Logarithms: rows 100–999 (the first three significant figures), columns 0–9
 * (the fourth), mean differences 1–9 (the fifth). The value is the mantissa.
 *
 * Natural sines, cosines and tangents: rows 0°–89°, columns every 6′, mean
 * differences for 1′–5′.
 */
import { buildTable, lookup, type LookupTrace, type PrintedTable, type TableSpec } from './table';

const FIVE = 1e5;
const RAD = Math.PI / 180;

function pad(n: number, width: number): string {
  return String(n).padStart(width, '0');
}

/** Split units (value × 1e5) into whole part and five decimal figures. */
function splitDecimal(units: number): { whole: string; figures: string } {
  const sign = units < 0 ? '-' : '';
  const a = Math.abs(units);
  return { whole: sign + String(Math.floor(a / FIVE)), figures: pad(a % FIVE, 5) };
}

export function formatDecimal(units: number): string {
  const { whole, figures } = splitDecimal(units);
  return `${whole}.${figures}`;
}

// ---------------------------------------------------------------- angles

/** Minutes of arc are the table's sub-steps. */
export function angleToN(degrees: number, minutes = 0): number {
  return degrees * 60 + minutes;
}

export function formatAngle(n: number): string {
  const whole = Math.round(n);
  // No-break space: an angle should never wrap between its degrees and minutes.
  return `${Math.floor(whole / 60)}°\u00a0${whole % 60}′`;
}

/** Degrees and decimal minutes, for showing a true (unrounded) angle. */
export function formatAngleFine(n: number, places = 1): string {
  const d = Math.floor(n / 60);
  return `${d}°\u00a0${(n - d * 60).toFixed(places)}′`;
}

function trigSpec(
  id: string,
  title: string,
  fn: (rad: number) => number,
  differences: TableSpec['differences'] = 'row',
): TableSpec {
  return {
    id,
    title,
    rowCount: 90,
    columns: 10,
    subdivisions: 6,
    differences,
    f: (n) => fn((n / 60) * RAD),
    scale: FIVE,
    rowLabel: (r) => `${r}°`,
    columnLabel: (c) => `${c * 6}′`,
    meanDiffLabel: (k) => `${k}′`,
    formatArgument: formatAngle,
    formatValue: formatDecimal,
    splitValue: splitDecimal,
  };
}

export const naturalSineSpec = trigSpec('sin', 'Natural Sines', Math.sin);
export const naturalCosineSpec = trigSpec('cos', 'Natural Cosines', Math.cos);
export const naturalTangentSpec = trigSpec('tan', 'Natural Tangents', Math.tan, 'local');

// ---------------------------------------------------------------- logarithms

export const logarithmSpec: TableSpec = {
  id: 'log',
  title: 'Logarithms',
  rowCount: 900,
  columns: 10,
  subdivisions: 10,
  differences: 'row',
  f: (n) => Math.log10(10000 + n) - 4,
  scale: FIVE,
  rowLabel: (r) => String(100 + r),
  columnLabel: (c) => String(c),
  meanDiffLabel: (k) => String(k),
  formatArgument: (n) => {
    const s = String(10000 + n);
    return `${s[0]}.${s.slice(1)}`;
  },
  formatValue: (u) => `.${pad(u, 5)}`,
  splitValue: (u) => ({ whole: '', figures: pad(u, 5) }),
};

// ---------------------------------------------------------------- shared instances

let tanTable: PrintedTable | undefined;
let sinTable: PrintedTable | undefined;
let cosTable: PrintedTable | undefined;
let logTable: PrintedTable | undefined;

export const tables = {
  get tan() {
    return (tanTable ??= buildTable(naturalTangentSpec));
  },
  get sin() {
    return (sinTable ??= buildTable(naturalSineSpec));
  },
  get cos() {
    return (cosTable ??= buildTable(naturalCosineSpec));
  },
  get log() {
    return (logTable ??= buildTable(logarithmSpec));
  },
};

// ---------------------------------------------------------------- logarithm of any number

export interface LogLookup {
  x: number;
  /** The five significant figures actually looked up, as an integer 10000–99999. */
  figures: number;
  /** Order of magnitude: the learner must supply this before the table can help. */
  characteristic: number;
  trace: LookupTrace;
  /** characteristic + mantissa from the book. */
  value: number;
}

/** Five significant figures of x and its order of magnitude. */
export function significantFigures(x: number): { figures: number; characteristic: number } {
  if (!(x > 0) || !Number.isFinite(x)) throw new RangeError(`no logarithm for ${x}`);
  let characteristic = Math.floor(Math.log10(x));
  let figures = Math.round((x / 10 ** characteristic) * 1e4);
  // Float noise or rounding can carry into the next decade (9.99996 -> 10.0000).
  if (figures >= 100000) {
    characteristic += 1;
    figures = Math.round(figures / 10);
  } else if (figures < 10000) {
    characteristic -= 1;
    figures = Math.round((x / 10 ** characteristic) * 1e4);
  }
  return { figures, characteristic };
}

export function logLookup(x: number): LogLookup {
  const { figures, characteristic } = significantFigures(x);
  const trace = lookup(tables.log, figures - 10000);
  return { x, figures, characteristic, trace, value: characteristic + trace.result / FIVE };
}
