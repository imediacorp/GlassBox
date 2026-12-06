import { describe, expect, it } from 'vitest';
import {
  bestSlope,
  drift,
  exactDecimal,
  figuresRight,
  firstWrongFigure,
  page,
  roundDecString,
  roundSig,
  slope,
  store,
  TRUE_SLOPE,
} from './model';

describe('exact decimals', () => {
  it('writes out every figure of a double', () => {
    expect(exactDecimal(0.1)).toBe('0.1000000000000000055511151231257827021181583404541015625');
    expect(exactDecimal(0.5)).toBe('0.5');
    expect(exactDecimal(94)).toBe('94');
    expect(exactDecimal(Math.fround(0.1))).toBe('0.100000001490116119384765625');
  });

  it('rounds decimal strings to five figures, carrying when it must', () => {
    expect(roundDecString('3.14159', 5)).toBe('3.1416');
    expect(roundDecString('0.333333', 5)).toBe('0.33333');
    expect(roundDecString('9.99996', 5)).toBe('10');
    expect(roundDecString('123456', 5)).toBe('123460');
    expect(roundDecString('0.1', 5)).toBe('0.1');
  });

  it('rounds numbers to significant figures', () => {
    expect(roundSig(10000.1, 5)).toBe(10000);
    expect(roundSig(0.000123456, 3)).toBeCloseTo(0.000123, 12);
  });
});

describe('the page', () => {
  it('finds where 0.1 first goes wrong on each machine', () => {
    expect(store('book', '0.1').firstWrong).toBeNull();
    expect(store('single', '0.1').firstWrong).toBe(9);
    expect(store('double', '0.1').firstWrong).toBe(17);
    expect(store('double', '3.14159').firstWrong).toBe(17);
    expect(store('book', '9.99996').firstWrong).toBe(6);
    expect(store('double', '0.5').firstWrong).toBeNull();
  });

  it('a value just under still counts as right until rounding gives it away', () => {
    expect(firstWrongFigure('1', '0.99999')).toBe(5);
    expect(firstWrongFigure('1', '0.9')).toBe(1);
  });

  it('measures the storage error exactly', () => {
    expect(store('double', '0.1').error).toBeCloseTo(5.551115123125783e-18, 30);
    expect(store('book', '3.14159').error).toBeCloseTo(0.00001, 12);
  });

  it('gives the neighbouring entries', () => {
    const d = page('double', store('double', '0.1'));
    expect(d.gap).toBe(2 ** -56);
    expect(d.lo).toBe(0.0625);
    const b = page('book', store('book', '0.1'));
    expect(b.prev).toBe('0.099999');
    expect(b.next).toBe('0.10001');
    expect(page('book', store('book', '3.14159')).next).toBe('3.1417');
  });
});

describe('the drift', () => {
  it('double precision drifts a little over a million additions of 0.1', () => {
    const last = drift('double', '0.1').at(-1)!;
    expect(last.n).toBe(1_000_000);
    expect(Math.abs(last.error)).toBeGreaterThan(1e-7);
    expect(Math.abs(last.error)).toBeLessThan(1e-4);
  });

  it('single precision drifts by hundreds', () => {
    const last = drift('single', '0.1').at(-1)!;
    expect(Math.abs(last.error)).toBeGreaterThan(100);
  });

  it('the book stops counting at 10,000: 10,000.1 has six figures', () => {
    const last = drift('book', '0.1').at(-1)!;
    expect(last.total).toBe(10000);
  });

  it('carrying the lost change fixes all three', () => {
    expect(Math.abs(drift('double', '0.1', 1_000_000, true).at(-1)!.error)).toBeLessThan(1e-9);
    expect(Math.abs(drift('single', '0.1', 1_000_000, true).at(-1)!.error)).toBeLessThan(0.05);
    expect(Math.abs(drift('book', '0.1', 1_000_000, true).at(-1)!.error)).toBeLessThan(1);
  });
});

describe('the slope', () => {
  it('a big step bends: the straight-line error dominates', () => {
    const p = slope('double', 0.1);
    expect(Math.abs(p.straight)).toBeGreaterThan(Math.abs(p.rounding) * 1000);
  });

  it('a tiny step cancels: rounding dominates', () => {
    const p = slope('double', 1e-13);
    expect(Math.abs(p.rounding)).toBeGreaterThan(Math.abs(p.straight) * 100);
  });

  it('too small a step and the difference is nothing at all', () => {
    expect(slope('book', 1e-6).estimate).toBe(0);
  });

  it('the best step is about the square root of the machine’s rounding', () => {
    const d = bestSlope('double');
    expect(d.h).toBeGreaterThan(1e-10);
    expect(d.h).toBeLessThan(1e-6);
    expect(figuresRight(d.estimate, TRUE_SLOPE)).toBeGreaterThanOrEqual(7);
    const s = bestSlope('single');
    expect(s.h).toBeGreaterThan(1e-5);
    expect(s.h).toBeLessThan(1e-1);
    const b = bestSlope('book');
    expect(figuresRight(b.estimate, TRUE_SLOPE)).toBeLessThanOrEqual(3);
  });
});
