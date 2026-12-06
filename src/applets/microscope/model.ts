/**
 * What happens between two printed entries: the straight line the book draws
 * across a step, how far the true curve sags away from it, and what the book's
 * mean differences actually give. Values are in units of the last printed figure.
 */
import { lookup, roundUnits, type LookupTrace, type PrintedTable } from '../../engine/table';
import { tables } from '../../engine/tables';

export type TableId = 'sin' | 'log' | 'tan';

export const TABLE_CHOICES: { id: TableId; name: string }[] = [
  { id: 'sin', name: 'Natural sines' },
  { id: 'log', name: 'Logarithms' },
  { id: 'tan', name: 'Natural tangents' },
];

export function tableFor(id: TableId): PrintedTable {
  return tables[id];
}

export interface Step {
  table: PrintedTable;
  trace: LookupTrace;
  /** Flat index of the printed entry just before the argument. */
  cellIndex: number;
  /** The printed entry before and after. */
  here: number;
  next: number;
  /** Differences the book adds for k = 0..S (0 first, the full step last), by the table's own rule. */
  parts: number[];
  /** What a single row-average block of mean differences would add, for comparison. */
  rowParts: number[];
  /** True value, in units, at k = 0..S. */
  truth: number[];
}

/** Everything about the step containing argument n. */
export function stepAt(table: PrintedTable, n: number): Step {
  const { subdivisions: S, columns: C, scale } = table.spec;
  const trace = lookup(table, n);
  const cellIndex = trace.cellN / S;
  const here = trace.tabulated;
  const next = roundUnits(table.spec.f(trace.cellN + S) * scale);
  const row = table.row(Math.floor(cellIndex / C));
  return {
    table,
    trace,
    cellIndex,
    here,
    next,
    parts: [0, ...table.partsFor(cellIndex), next - here],
    rowParts: [0, ...row.meanDiffs, next - here],
    truth: Array.from({ length: S + 1 }, (_, k) => table.spec.f(trace.cellN + k) * scale),
  };
}

/** The straight line the book draws between its two printed entries, at fractional sub-step t. */
export function chordAt(step: Step, t: number): number {
  const S = step.table.spec.subdivisions;
  return step.here + ((step.next - step.here) * t) / S;
}

/** Straight line minus true curve, in units, at fractional sub-step t (0..S). */
export function gapAt(step: Step, t: number): number {
  return chordAt(step, t) - step.table.spec.f(step.trace.cellN + t) * step.table.spec.scale;
}

/**
 * The largest gap between the true curve and the straight line drawn between
 * its exact (unrounded) end points: the curve's own sag across the step.
 * Roughly h²·|f″|/8, so halving the step quarters it.
 */
export function sag(table: PrintedTable, cellN: number): number {
  const { subdivisions: S, scale, f } = table.spec;
  const a = f(cellN) * scale;
  const b = f(cellN + S) * scale;
  let worst = 0;
  for (let i = 1; i < 64; i++) {
    const t = (i / 64) * S;
    worst = Math.max(worst, Math.abs(a + ((b - a) * t) / S - f(cellN + t) * scale));
  }
  return worst;
}

/** Worst error per row using the table's own rule (what the book delivers). */
export function rowErrors(table: PrintedTable): number[] {
  return Array.from({ length: table.rowCount }, (_, r) => table.row(r).maxInterpolationError);
}

/** Worst error per row had the table used one row-average block of mean differences. */
export function rowAverageErrors(table: PrintedTable): number[] {
  const { columns: C, subdivisions: S, scale, f } = table.spec;
  return Array.from({ length: table.rowCount }, (_, r) => {
    const row = table.row(r);
    let worst = 0;
    for (let j = 0; j < C; j++) {
      for (let k = 1; k < S; k++) {
        const n = (r * C + j) * S + k;
        const truth = roundUnits(f(n) * scale);
        worst = Math.max(worst, Math.abs(row.cells[j]! + row.meanDiffs[k - 1]! - truth));
      }
    }
    return worst;
  });
}

// ------------------------------------------------------------------ the learner's own interpolation

/**
 * Read what the learner typed as a value in units of the last figure.
 * Accepts the printed figures ("53628"), or a decimal ("0.53628", ".37025", "1.00290").
 */
export function parseUnits(text: string, scale: number): number | null {
  const t = text.trim().replace(/[\s,]/g, '').replace('·', '.');
  if (!t) return null;
  if (!/^\d*\.?\d+$|^\d+\.$/.test(t)) return null;
  if (t.includes('.')) return Math.round(Number(t) * scale);
  return Number(t);
}

// ------------------------------------------------------------------ arguments

/** Logs: five significant figures 1.0000–9.9999 to n. */
export function logArgToN(x: number): number | null {
  if (!(x >= 1 && x < 10)) return null;
  const figures = Math.round(x * 1e4);
  return figures >= 100000 ? null : figures - 10000;
}

export function trigArgToN(degrees: number, minutes: number): number | null {
  const n = Math.round(degrees * 60 + minutes);
  return n >= 0 && n < 90 * 60 ? n : null;
}

export interface Preset {
  label: string;
  table: TableId;
  n: number;
  note: string;
}

export const PRESETS: Preset[] = [
  { label: 'sin 32° 27′', table: 'sin', n: 32 * 60 + 27, note: 'Half-way between two entries' },
  { label: 'log 2.3456', table: 'log', n: 23456 - 10000, note: 'A fifth figure from the mean differences' },
  { label: 'log π', table: 'log', n: 31416 - 10000, note: 'log 3.1416' },
  { label: 'tan 26° 34′', table: 'tan', n: 26 * 60 + 34, note: 'The hoop, from the clinometer' },
  { label: 'tan 84° 3′', table: 'tan', n: 84 * 60 + 3, note: 'Where straight lines start to fail' },
];
