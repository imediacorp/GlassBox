import { describe, expect, it } from 'vitest';
import {
  PROBLEMS,
  barText,
  characteristicOf,
  fromUnits,
  judgeEstimate,
  opLabel,
  placePoint,
  scaleLog,
  solve,
  toUnits,
} from './model';

describe('book logarithms', () => {
  it('keeps the mantissa positive when the characteristic is negative', () => {
    const l = fromUnits(-145967); // log 0.0347 = −1.45967
    expect(l).toEqual({ characteristic: -2, mantissa: 54033 });
    expect(barText(l)).toBe('2̅.54033');
    expect(toUnits(l)).toBe(-145967);
  });

  it('finds the characteristic: where the decimal point is', () => {
    expect(characteristicOf(94)).toBe(1);
    expect(characteristicOf(0.00285)).toBe(-3);
    expect(characteristicOf(92960000)).toBe(7);
    expect(characteristicOf(1.035)).toBe(0);
    expect(characteristicOf(0.5)).toBe(-1);
  });

  it('halves a bar characteristic by moving it to an even one first', () => {
    // 1̄.79358 ÷ 2 = (2̄ + 1.79358) ÷ 2 = 1̄.89679
    const { scaled, adjust } = scaleLog({ characteristic: -1, mantissa: 79358 }, 1, 2);
    expect(adjust).toEqual({ characteristic: -2, whole: 1, mantissa: 79358 });
    expect(scaled).toEqual({ characteristic: -1, mantissa: 89679 });
  });

  it('subtracts by adding the complement', () => {
    // −1.50745 = 2̄.49255
    expect(scaleLog({ characteristic: 1, mantissa: 50745 }, -1, 1).scaled).toEqual({ characteristic: -2, mantissa: 49255 });
  });
});

describe('the problems', () => {
  for (const p of PROBLEMS) {
    it(`${p.title}: the book lands within its five figures`, () => {
      const s = solve(p);
      expect(s.total.mantissa).toBeGreaterThanOrEqual(0);
      expect(s.total.mantissa).toBeLessThan(100000);
      expect(Math.floor(Math.log10(s.exact))).toBe(s.total.characteristic);
      // Twenty and forty-two times a rounded log loses figures; the rest are good to a few units in 10⁴.
      const big = p.terms.some((t) => Math.abs(t.power.num) >= 20);
      expect(Math.abs(s.relError)).toBeLessThan(big ? 1e-3 : 2e-4);
    });
  }

  it('gets the worked answers', () => {
    const near = (id: string) => solve(PROBLEMS.find((p) => p.id === id)!).answer;
    expect(near('paint')).toBeCloseTo(13.395, 2);
    expect(near('light')).toBeCloseTo(499.03, 0);
    expect(near('fall')).toBeCloseTo(0.7885, 3);
    expect(near('growth')).toBeCloseTo(1.9898, 2);
    expect(near('fold') / 1e5).toBeCloseTo(2.707, 1);
    expect(near('ball')).toBeCloseTo(0.7937, 3);
  });

  it('carries mantissa overflow into the characteristic', () => {
    const s = solve(PROBLEMS[0]!); // 94 × 50 × 0.00285
    expect(s.carry).toBe(2);
    expect(s.characteristicSum).toBe(-1);
    expect(s.total.characteristic).toBe(1);
  });
});

describe('placing the point', () => {
  it('uses the characteristic', () => {
    expect(placePoint(19898, 0)).toBe('1.9898');
    expect(placePoint(19898, -2)).toBe('0.019898');
    expect(placePoint(13395, 1)).toBe('13.395');
    expect(placePoint(17150, 5)).toBe('171,500');
    expect(placePoint(49903, 2)).toBe('499.03');
    expect(placePoint(50000, 3)).toBe('5,000');
  });
});

describe('estimates', () => {
  it('praises the right size and flags the wrong decimal point', () => {
    expect(judgeEstimate(15, 13.4).ok).toBe(true);
    expect(judgeEstimate(1.3, 13.4).ok).toBe(false);
    expect(judgeEstimate(1.3, 13.4).text).toMatch(/ten times/);
    expect(judgeEstimate(13400, 13.4).text).toMatch(/3 powers of ten/);
  });

  it('labels the operations', () => {
    expect(opLabel(PROBLEMS[1]!.terms[1]!)).toBe('÷ 186,282');
    expect(opLabel(PROBLEMS[3]!.terms[0]!)).toBe('× 1.035²⁰');
    expect(opLabel(PROBLEMS[2]!.terms[1]!)).toBe('÷ √32.17');
  });
});
