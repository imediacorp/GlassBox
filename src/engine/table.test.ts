import { describe, expect, it } from 'vitest';
import { inverseLookup, lookup } from './table';
import { angleToN, formatAngle, logLookup, significantFigures, tables } from './tables';

describe('natural tangents', () => {
  const tan = tables.tan;

  it('prints the values found in five-figure books', () => {
    expect(tan.row(26).cells[5]).toBe(49858); // tan 26° 30′
    expect(tan.row(26).cells[6]).toBe(50076); // tan 26° 36′
    expect(tan.row(45).cells[0]).toBe(100000); // tan 45°
    expect(tan.row(0).cells[0]).toBe(0);
    expect(tan.row(60).cells[0]).toBe(173205); // √3
  });

  it('reads tan 26° 34′ with a mean difference', () => {
    const t = lookup(tan, angleToN(26, 34));
    expect([t.row, t.column, t.k]).toEqual([26, 5, 4]);
    expect(t.tabulated).toBe(49858);
    expect(t.meanDiff).toBe(145);
    expect(t.result).toBe(50003);
    expect(Math.abs(t.error)).toBeLessThanOrEqual(1);
  });

  it('finds the angle whose tangent is 0.50000 (the 10 ft rim from 20 ft)', () => {
    const t = inverseLookup(tan, 50000)!;
    expect(t.tabulated).toBe(49858);
    expect(t.remainder).toBe(142);
    expect(t.k).toBe(4);
    expect(t.meanDiff).toBe(145);
    expect(formatAngle(t.n)).toBe('26°\u00a034′');
    expect(t.exactN / 60).toBeCloseTo((Math.atan(0.5) * 180) / Math.PI, 9);
  });

  it('lands exactly on a printed cell when it can', () => {
    expect(inverseLookup(tan, 100000)!.n).toBe(angleToN(45));
  });

  it('rounds up to the next cell when the remainder is nearly a whole step', () => {
    const t = inverseLookup(tan, 50060)!; // just short of tan 26° 36′
    expect(t.n).toBe(angleToN(26, 36));
  });

  it('proportional parts hold to five figures up to the high seventies, then break down', () => {
    for (let r = 0; r < 70; r++) expect(tan.row(r).maxInterpolationError).toBeLessThanOrEqual(2);
    expect(tan.row(89).maxInterpolationError).toBeGreaterThan(1000);
  });

  it('a row-average mean difference would not have been good enough for tangents', () => {
    // At the end of the row the steps are well above the row's average.
    const r = tan.row(45);
    const withRowAverage = r.cells[9]! + r.meanDiffs[4]!; // tan 45° 59′
    expect(Math.abs(withRowAverage - Math.round(lookup(tan, angleToN(45, 59)).exact))).toBeGreaterThan(3);
  });

  it('rejects values off the page', () => {
    expect(inverseLookup(tan, -5)).toBeNull();
    expect(() => lookup(tan, -1)).toThrow(RangeError);
    expect(() => lookup(tan, 90 * 60)).toThrow(RangeError);
  });
});

describe('natural sines and cosines', () => {
  it('sin 30° and cos 60° are a half', () => {
    expect(lookup(tables.sin, angleToN(30)).result).toBe(50000);
    expect(lookup(tables.cos, angleToN(60)).result).toBe(50000);
  });

  it('cosine mean differences are subtracted', () => {
    const t = lookup(tables.cos, angleToN(60, 3));
    expect(t.meanDiff).toBeLessThan(0);
    expect(Math.abs(t.error)).toBeLessThanOrEqual(1);
  });

  it('inverse works on a falling table', () => {
    const t = inverseLookup(tables.cos, 50000)!;
    expect(formatAngle(t.n)).toBe('60°\u00a00′');
    const u = inverseLookup(tables.cos, 86603)!; // cos 30°
    expect(formatAngle(u.n)).toBe('30°\u00a00′');
  });
});

describe('logarithms', () => {
  it('prints the familiar mantissas', () => {
    expect(lookup(tables.log, 20000 - 10000).result).toBe(30103); // log 2
    expect(lookup(tables.log, 30000 - 10000).result).toBe(47712); // log 3
    expect(lookup(tables.log, 31416 - 10000).result).toBe(49715); // log π
  });

  it('separates the characteristic from the mantissa', () => {
    const l = logLookup(482);
    expect(l.characteristic).toBe(2);
    expect(l.figures).toBe(48200);
    expect(l.value).toBeCloseTo(Math.log10(482), 5);
    expect(logLookup(0.031).characteristic).toBe(-2);
  });

  it('every row interpolates to within a unit or two of the truth', () => {
    for (const t of [tables.sin, tables.cos]) {
      for (let r = 0; r < 90; r++) expect(t.row(r).maxInterpolationError).toBeLessThanOrEqual(2);
    }
    for (let r = 0; r < tables.log.rowCount; r++) {
      expect(tables.log.row(r).maxInterpolationError).toBeLessThanOrEqual(2);
    }
  });

  it('every five-figure look-up is within two units of the true mantissa', () => {
    for (let n = 0; n <= tables.log.maxN; n += 7) {
      expect(Math.abs(lookup(tables.log, n).error)).toBeLessThan(2);
    }
  });

  it('handles rounding that carries into the next decade', () => {
    expect(significantFigures(9.999996)).toEqual({ figures: 10000, characteristic: 1 });
    expect(significantFigures(1000)).toEqual({ figures: 10000, characteristic: 3 });
  });
});
