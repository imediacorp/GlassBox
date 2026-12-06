import { describe, expect, it } from 'vitest';
import { tables } from '../../engine/tables';
import {
  bestHalving,
  briggs,
  buildRow,
  errorParts,
  fixedToString,
  isqrtRound,
  settled,
  sqrtFixed,
  toFixedInt,
  toUnits,
} from './model';

describe('exact decimal arithmetic', () => {
  it('takes rounded integer square roots', () => {
    expect(isqrtRound(0n)).toBe(0n);
    expect(isqrtRound(15n)).toBe(4n);
    expect(isqrtRound(20n)).toBe(4n); // 4.47
    expect(isqrtRound(21n)).toBe(5n); // 4.58
    const big = 10n ** 40n;
    expect(isqrtRound(big)).toBe(10n ** 20n);
  });

  it('reads and writes fixed-point decimals', () => {
    expect(toFixedInt('2', 4)).toBe(20000n);
    expect(toFixedInt('3.14159', 3)).toBe(3142n);
    expect(fixedToString(14142n, 4)).toBe('1.4142');
    expect(fixedToString(sqrtFixed(toFixedInt('2', 9), 9), 9)).toBe('1.414213562');
  });
});

describe("Briggs' halvings", () => {
  it('closes in on log 2', () => {
    const run = briggs('2', 30, 40);
    expect(run[0]!.estimate).toBeCloseTo(1 / 9, 12); // (2 − 1) / (10 − 1)
    expect(Math.abs(run[30]!.estimate - Math.log10(2))).toBeLessThan(1e-9);
  });

  it('runs out of digits if it halves too often', () => {
    const run = briggs('2', 8, 40);
    const last = run[40]!;
    expect(Number.isNaN(last.estimate) || Math.abs(last.estimate - Math.log10(2)) > 0.01).toBe(true);
  });

  it('splits the error into the straight-line step and the rounding', () => {
    const run = briggs('2', 10, 30);
    const parts = errorParts('2', run);
    // Early on the straight line is the problem; late, the rounding is.
    expect(Math.abs(parts[3]!.straight)).toBeGreaterThan(Math.abs(parts[3]!.rounding));
    expect(Math.abs(parts[28]!.rounding)).toBeGreaterThan(Math.abs(parts[28]!.straight));
    // The straight-line error halves with every root.
    expect(parts[11]!.straight / parts[10]!.straight).toBeCloseTo(0.5, 2);
  });

  it('needs more than ten figures for five-figure logs to be safe, and finds a best count', () => {
    const ten = bestHalving('2', 10);
    const fifteen = bestHalving('2', 15);
    expect(fifteen.error).toBeLessThan(ten.error);
    expect(fifteen.error).toBeLessThan(5e-7);
    expect(fifteen.n).toBeGreaterThan(ten.n);
  });

  it('counts settled digits', () => {
    expect(settled('0.30103', '0.30109')).toBe(6);
    expect(settled('0.3', '0.4')).toBe(2);
  });
});

describe('building a row', () => {
  it('matches the printed row when done carefully', () => {
    const cells = buildRow(200, 20, 25);
    const printed = tables.log.row(100).cells;
    cells.forEach((c, i) => expect(c.yours, c.x).toBe(printed[i]));
    expect(cells[3]!.x).toBe('2.003');
  });

  it('logs of 1 come out as zero', () => {
    expect(buildRow(100, 12, 15)[0]!.yours).toBe(0);
    expect(toUnits(0.301029995)).toBe(30103);
  });
});
