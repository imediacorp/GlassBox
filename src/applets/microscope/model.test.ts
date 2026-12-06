import { describe, expect, it } from 'vitest';
import { buildTable } from '../../engine/table';
import { naturalSineSpec, tables } from '../../engine/tables';
import {
  PRESETS,
  chordAt,
  gapAt,
  logArgToN,
  parseUnits,
  rowAverageErrors,
  rowErrors,
  sag,
  stepAt,
  trigArgToN,
} from './model';

describe('a step between two printed entries', () => {
  it('sin 32° 27′ sits half-way between sin 32° 24′ and sin 32° 30′', () => {
    const s = stepAt(tables.sin, 32 * 60 + 27);
    expect(s.here).toBe(53583); // sin 32° 24′
    expect(s.next).toBe(53730); // sin 32° 30′
    expect(s.trace.k).toBe(3);
    expect(s.parts).toHaveLength(7);
    expect(s.parts[0]).toBe(0);
    expect(s.parts[6]).toBe(s.next - s.here);
    expect(Math.abs(s.trace.result - s.truth[3]!)).toBeLessThan(1.5);
  });

  it('the chord runs from one printed entry to the next', () => {
    const s = stepAt(tables.tan, 26 * 60 + 34);
    expect(chordAt(s, 0)).toBe(s.here);
    expect(chordAt(s, 6)).toBe(s.next);
    // At the ends the only gap is the rounding of the printed entries.
    expect(Math.abs(gapAt(s, 0))).toBeLessThanOrEqual(0.5);
    expect(Math.abs(gapAt(s, 6))).toBeLessThanOrEqual(0.5);
  });

  it('a concave curve (sine) sags below its chord; a convex one (tangent) bulges above', () => {
    const sinStep = stepAt(tables.sin, 60 * 60 + 3);
    const sinExact = (t: number) => tables.sin.spec.f(sinStep.trace.cellN + t) * 1e5;
    expect(sinExact(3)).toBeGreaterThan((sinExact(0) + sinExact(6)) / 2);
    const tanStep = stepAt(tables.tan, 80 * 60 + 3);
    const tanExact = (t: number) => tables.tan.spec.f(tanStep.trace.cellN + t) * 1e5;
    expect(tanExact(3)).toBeLessThan((tanExact(0) + tanExact(6)) / 2);
  });
});

describe('sag', () => {
  it('halving the step quarters the sag', () => {
    // A table whose columns are 12′ apart instead of 6′, starting at the same point (60°).
    const coarse = buildTable({ ...naturalSineSpec, subdivisions: 12 });
    const ratio = sag(coarse, 60 * 60) / sag(tables.sin, 60 * 60);
    expect(ratio).toBeCloseTo(4, 1);
  });

  it('is well under a unit for sines and logs, and huge for tangents near 90°', () => {
    expect(sag(tables.sin, 45 * 60)).toBeLessThan(0.5);
    expect(sag(tables.log, 0)).toBeLessThan(0.5);
    expect(sag(tables.tan, 89 * 60)).toBeGreaterThan(1000);
  });
});

describe('where straight lines fail', () => {
  it('row averages are fine for sines but not for steep tangents', () => {
    expect(Math.max(...rowAverageErrors(tables.sin))).toBeLessThanOrEqual(2);
    expect(rowAverageErrors(tables.tan)[45]).toBeGreaterThan(3);
  });

  it('the book’s own rule matches the engine', () => {
    expect(rowErrors(tables.tan)[30]).toBe(tables.tan.row(30).maxInterpolationError);
  });

  it('the steep-tangent preset really is past the point of failure', () => {
    const preset = PRESETS.find((p) => p.label.startsWith('tan 84'))!;
    expect(tables.tan.row(Math.floor(preset.n / 60)).maxInterpolationError).toBeGreaterThan(3);
  });
});

describe('reading arguments and answers', () => {
  it('parses five-figure answers in the forms people write them', () => {
    expect(parseUnits('53654', 1e5)).toBe(53654);
    expect(parseUnits('0.53654', 1e5)).toBe(53654);
    expect(parseUnits('.37025', 1e5)).toBe(37025);
    expect(parseUnits('·37025', 1e5)).toBe(37025);
    expect(parseUnits('1.00290', 1e5)).toBe(100290);
    expect(parseUnits('', 1e5)).toBeNull();
    expect(parseUnits('abc', 1e5)).toBeNull();
    expect(parseUnits('1.2.3', 1e5)).toBeNull();
  });

  it('maps arguments to table positions', () => {
    expect(logArgToN(2.3456)).toBe(13456);
    expect(logArgToN(1)).toBe(0);
    expect(logArgToN(10)).toBeNull();
    expect(logArgToN(0.5)).toBeNull();
    expect(trigArgToN(26, 34)).toBe(1594);
    expect(trigArgToN(90, 0)).toBeNull();
  });
});
