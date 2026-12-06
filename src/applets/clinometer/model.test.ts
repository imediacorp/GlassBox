import { describe, expect, it } from 'vitest';
import { angleTo, bestBaseline, checkBudget, heightAt, heightUncertainty, readInstrument, setBudget } from './model';

describe('clinometer geometry', () => {
  it('the classic case: 10 ft rim from 20 ft is tan⁻¹ ½', () => {
    expect(angleTo(20, 0, 10) / 60).toBeCloseTo(26.5651, 4);
    expect(heightAt(20, 0, angleTo(20, 0, 10))).toBeCloseTo(10, 10);
  });

  it('eye height is added back', () => {
    expect(heightAt(20, 5, angleTo(20, 5, 10))).toBeCloseTo(10, 10);
    expect(angleTo(20, 5, 10) / 60).toBeCloseTo(14.0362, 4);
  });

  it('instruments round to their graduation', () => {
    expect(readInstrument(26 * 60 + 34, 60)).toBe(27 * 60);
    expect(readInstrument(26 * 60 + 34, 30)).toBe(26 * 60 + 30);
    expect(readInstrument(26 * 60 + 34, 10)).toBe(26 * 60 + 30);
    expect(readInstrument(26 * 60 + 36, 10)).toBe(26 * 60 + 40);
  });

  it('half a degree of misreading at 20 ft is about 2.6 inches', () => {
    expect(heightUncertainty(20, 0, 10, 60) * 12).toBeCloseTo(2.62, 2);
  });

  it('the error is smallest standing as far away as the rim is high', () => {
    const best = bestBaseline(0, 10);
    expect(best).toBe(10);
    const at = (b: number) => heightUncertainty(b, 0, 10, 60);
    expect(at(best)).toBeLessThan(at(best - 0.5));
    expect(at(best)).toBeLessThan(at(best + 0.5));
    expect(at(best) * 12).toBeCloseTo(2.09, 2);
  });
});

describe('error budgets add up', () => {
  it('setting the rim', () => {
    const b = setBudget({ baseline: 20, eye: 0, target: 10, bookAngle: 1594, setting: 1620, rim: 10.3 });
    expect(b.table + b.instrument + b.alignment).toBeCloseTo(b.total, 12);
    expect(b.total).toBeCloseTo(0.3, 12);
    expect(Math.abs(b.table)).toBeLessThan(0.001);
  });

  it('checking the rim', () => {
    const p = { baseline: 20, eye: 0, rim: 9.8, aim: angleTo(20, 0, 9.8) + 3, reading: 1560, bookTan: 0.48773 };
    const b = checkBudget(p);
    expect(b.aim + b.instrument + b.table).toBeCloseTo(b.total, 12);
    expect(b.aim).toBeGreaterThan(0);
  });
});
