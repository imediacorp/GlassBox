/**
 * The Castle table engine.
 *
 * A five-figure table in Castle's book is a grid: each printed row covers one
 * stretch of the argument, ten columns step through it, and a block of
 * "mean differences" on the right lets you add one more figure by simple
 * proportion. This module computes such tables from scratch and records every
 * step of a look-up, so an applet can show the learner exactly what the book
 * asks them to do, and how far that answer is from the truth.
 *
 * Arguments are measured in whole sub-steps (`n`) from the start of the table:
 *   row    = floor(n / (columns * subdivisions))
 *   column = floor(n / subdivisions) % columns
 *   k      = n % subdivisions          (the mean-difference column to use)
 * Values are integers in units of the last printed figure.
 */

export interface TableSpec {
  id: string;
  title: string;
  /** Number of printed rows. */
  rowCount: number;
  /** Tabulated columns per row (ten in Castle-style tables). */
  columns: number;
  /** Sub-steps between adjacent columns. Mean differences are printed for 1..subdivisions-1. */
  subdivisions: number;
  /**
   * How the extra figure is interpolated.
   * - 'row':   one block of mean differences per printed row (logs, sines, cosines).
   * - 'local': proportional parts of the actual step to the next entry. Tangents need this:
   *            their steps grow so fast that a row average is off by 5 units at 45°.
   */
  differences: 'row' | 'local';
  /** The function, at argument `n` sub-steps from the start (may be fractional). */
  f: (n: number) => number;
  /** f(n) * scale, rounded, is the printed integer. 1e5 for five figures. */
  scale: number;
  rowLabel: (row: number) => string;
  columnLabel: (column: number) => string;
  meanDiffLabel: (k: number) => string;
  /** Human-readable argument, e.g. "26° 34′" or "2.3456". */
  formatArgument: (n: number) => string;
  /** Human-readable value, e.g. "0.49858". */
  formatValue: (units: number) => string;
  /** How a cell is printed on the page: a whole-number part and the five figures. */
  splitValue: (units: number) => { whole: string; figures: string };
}

export interface TableRow {
  index: number;
  label: string;
  /** Printed values, in units of the last figure. */
  cells: number[];
  /** Row-average mean differences for k = 1..subdivisions-1 (index k-1). Negative for falling tables. */
  meanDiffs: number[];
  /** Average change per column step across the row, in units. */
  difference: number;
  /**
   * Worst disagreement, in units, between "cell + difference" (using the table's own
   * interpolation rule) and the correctly rounded value.
   */
  maxInterpolationError: number;
}

export interface LookupTrace {
  /** The argument asked for, in sub-steps. */
  n: number;
  row: number;
  column: number;
  /** Mean-difference column used (0 means none needed). */
  k: number;
  /** Argument of the printed cell used. */
  cellN: number;
  /** The printed value read from the cell. */
  tabulated: number;
  /** The mean difference added (signed). */
  meanDiff: number;
  /** tabulated + meanDiff: the book's answer, in units. */
  result: number;
  /** The true value times scale, unrounded. */
  exact: number;
  /** result - exact, in units of the last figure. */
  error: number;
}

export interface InverseTrace {
  /** The value looked for, in units. */
  target: number;
  row: number;
  column: number;
  /** Argument of the cell just short of the target. */
  cellN: number;
  tabulated: number;
  /** target - tabulated (signed). */
  remainder: number;
  /** Mean-difference column chosen (0..subdivisions, where subdivisions means "the next cell"). */
  k: number;
  /** The mean difference (or full step) that best matches the remainder. */
  meanDiff: number;
  /** The book's answer: cellN + k. */
  n: number;
  /** The true argument, fractional, found by bisection. */
  exactN: number;
}

export interface PrintedTable {
  spec: TableSpec;
  rowCount: number;
  row(index: number): TableRow;
  /** Printed value at flat cell index i (i = row * columns + column). */
  cell(i: number): number;
  /** The largest argument the table covers, in sub-steps. */
  maxN: number;
  /** Differences to add for k = 1..subdivisions-1 after reading flat cell i, per the table's rule. */
  partsFor(i: number): number[];
}

/** Round half away from zero; guards the .5 boundary against float noise. */
export function roundUnits(x: number): number {
  const r = Math.round(Math.abs(x) + 1e-9);
  return x < 0 ? -r : r;
}

export function buildTable(spec: TableSpec): PrintedTable {
  const { columns: C, subdivisions: S, scale } = spec;
  const rowSpan = C * S;
  const cache = new Map<number, TableRow>();
  const units = (n: number) => roundUnits(spec.f(n) * scale);

  function row(index: number): TableRow {
    if (index < 0 || index >= spec.rowCount) throw new RangeError(`row ${index} outside table ${spec.id}`);
    const hit = cache.get(index);
    if (hit) return hit;

    const n0 = index * rowSpan;
    const cells = Array.from({ length: C }, (_, j) => units(n0 + j * S));
    // Average step measured inside the row, so the last row never needs f past the table's end
    // (tan 90° is infinite).
    const difference = ((spec.f(n0 + (C - 1) * S) - spec.f(n0)) * scale) / (C - 1);
    const meanDiffs = Array.from({ length: S - 1 }, (_, i) => roundUnits(((i + 1) * difference) / S));

    let maxInterpolationError = 0;
    for (let j = 0; j < C; j++) {
      const parts = spec.differences === 'row' ? meanDiffs : localParts(cells[j]!, units(n0 + (j + 1) * S));
      for (let k = 1; k < S; k++) {
        const truth = units(n0 + j * S + k);
        const book = cells[j]! + parts[k - 1]!;
        maxInterpolationError = Math.max(maxInterpolationError, Math.abs(truth - book));
      }
    }

    const built: TableRow = { index, label: spec.rowLabel(index), cells, meanDiffs, difference, maxInterpolationError };
    cache.set(index, built);
    return built;
  }

  /** Proportional parts of one step: k/S of the difference to the next entry. */
  function localParts(here: number, next: number): number[] {
    const step = next - here;
    return Array.from({ length: S - 1 }, (_, i) => (Number.isFinite(step) ? roundUnits(((i + 1) * step) / S) : NaN));
  }

  const cell = (i: number) => row(Math.floor(i / C)).cells[i % C]!;

  return {
    spec,
    rowCount: spec.rowCount,
    row,
    cell,
    maxN: spec.rowCount * rowSpan - 1,
    partsFor(i) {
      if (spec.differences === 'row') return row(Math.floor(i / C)).meanDiffs;
      // The next entry may lie past the last printed row (tan 90°): compute it, it is just unprintable.
      return localParts(cell(i), units((i + 1) * S));
    },
  };
}

/** Read the value at argument n the way the book teaches: cell, then add the mean difference. */
export function lookup(table: PrintedTable, n: number): LookupTrace {
  const { columns: C, subdivisions: S, scale } = table.spec;
  if (!Number.isInteger(n) || n < 0 || n > table.maxN) {
    throw new RangeError(`argument ${n} outside table ${table.spec.id}`);
  }
  const rowIndex = Math.floor(n / (C * S));
  const column = Math.floor(n / S) % C;
  const k = n % S;
  const tabulated = table.row(rowIndex).cells[column]!;
  const meanDiff = k === 0 ? 0 : table.partsFor(rowIndex * C + column)[k - 1]!;
  const result = tabulated + meanDiff;
  const exact = table.spec.f(n) * scale;
  return { n, row: rowIndex, column, k, cellN: n - k, tabulated, meanDiff, result, exact, error: result - exact };
}

/**
 * Find the argument whose value is `target` (in units), the way the book teaches:
 * find the printed value just short of it, then pick the mean difference that
 * best matches what is left over. Returns null if the value is off the page.
 */
export function inverseLookup(table: PrintedTable, target: number): InverseTrace | null {
  const { columns: C, subdivisions: S, scale } = table.spec;
  const cellCount = table.rowCount * C;
  const first = table.cell(0);
  const last = table.cell(cellCount - 1);
  const rising = last > first;
  // Position along the table in the direction values grow.
  const ahead = (a: number, b: number) => (rising ? a > b : a < b);

  if (ahead(first, target) || ahead(target, last)) return null;

  // Last cell not past the target.
  let lo = 0;
  let hi = cellCount - 1;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (ahead(table.cell(mid), target)) hi = mid - 1;
    else lo = mid;
  }
  const i = lo;
  const rowIndex = Math.floor(i / C);
  const column = i % C;
  const tabulated = table.cell(i);
  const remainder = target - tabulated;

  const candidates = [0, ...table.partsFor(i)];
  if (i + 1 < cellCount) candidates.push(table.cell(i + 1) - tabulated);
  let k = 0;
  for (let c = 1; c < candidates.length; c++) {
    if (Math.abs(candidates[c]! - remainder) < Math.abs(candidates[k]! - remainder)) k = c;
  }

  const cellN = i * S;
  return {
    target,
    row: rowIndex,
    column,
    cellN,
    tabulated,
    remainder,
    k,
    meanDiff: candidates[k]!,
    n: cellN + k,
    exactN: solve(table.spec, target / scale, cellN, Math.min(cellN + S, table.maxN), rising),
  };
}

function solve(spec: TableSpec, y: number, lo: number, hi: number, rising: boolean): number {
  for (let it = 0; it < 60; it++) {
    const mid = (lo + hi) / 2;
    if (spec.f(mid) < y === rising) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}
