import { describe, expect, it } from 'vitest';
import {
  COURT,
  STEPS,
  audit,
  blueprint,
  cornerFromDiagonals,
  crossings,
  dist,
  fmt,
  fmtAngle,
  fmtIn,
  intended,
  onAlong,
  rng,
  sidelineSwing,
  slipped,
  type PointId,
  type Points,
  type Step,
} from './model';

const stepFor = (id: PointId) => STEPS.find((s) => 'id' in s && s.id === id) as Step;

/** Stake every point exactly where the tapes say, in step order. */
function perfectCourt(k: number): Points {
  const pts: Points = { A: { x: 0, y: 0 } };
  for (const s of STEPS) {
    if (s.kind === 'along' || s.kind === 'cross') {
      const p = intended(s, pts, k);
      expect(p, s.id).not.toBeNull();
      pts[s.id] = p!;
    }
  }
  return pts;
}

describe('tape readings', () => {
  it('reads feet and inches to the eighth', () => {
    expect(fmt(50)).toBe('50′');
    expect(fmt(25 + 6.5 / 12)).toBe('25′ 6½″');
    expect(fmt(1 / 96)).toBe('0′ ⅛″');
    expect(fmt(19 + 9 / 12)).toBe('19′ 9″');
    expect(fmt(11.99999)).toBe('12′');
    expect(fmt(-0.0001)).toBe('0′');
    expect(fmt(-(1 + 1 / 12))).toBe('−1′ 1″');
  });

  it('reads small distances in inches', () => {
    expect(fmtIn(0)).toBe('0″');
    expect(fmtIn(3 / 96)).toBe('⅜″');
    expect(fmtIn(29 / 96)).toBe('3⅝″');
    expect(fmtIn(-2 / 12)).toBe('−2″');
    expect(fmtIn(1 / 96, true)).toBe('+⅛″');
    expect(fmtIn(1.5)).toBe('18″');
  });

  it('reads angles in degrees and minutes', () => {
    expect(fmtAngle(90)).toBe('90° 0′');
    expect(fmtAngle(90 + 23 / 60)).toBe('90° 23′');
    expect(fmtAngle(89.9999)).toBe('90° 0′');
  });
});

describe('geometry', () => {
  it('crosses two tapes where a 3-4-5 triangle says', () => {
    const [p, q] = crossings({ x: 0, y: 0 }, 3, { x: 4, y: 0 }, 5);
    expect(p!.x).toBeCloseTo(0);
    expect(Math.abs(p!.y)).toBeCloseTo(3);
    expect(q!.y).toBeCloseTo(-p!.y);
  });

  it('finds no crossing when the tapes cannot meet', () => {
    expect(crossings({ x: 0, y: 0 }, 1, { x: 10, y: 0 }, 2)).toEqual([]);
  });

  it('keeps along-step points on their line', () => {
    const p = onAlong(stepFor('B') as Extract<Step, { kind: 'along' }>, { A: { x: 0, y: 0 } }, { x: 30, y: 4 });
    expect(p).toEqual({ x: 30, y: 0 });
  });
});

describe('the layout, done perfectly', () => {
  for (const k of [1, 2, 5]) {
    it(`matches the blueprint with a ${3 * k}-${4 * k}-${5 * k} triangle`, () => {
      const pts = perfectCourt(k);
      const bp = blueprint(k);
      for (const id of Object.keys(bp) as PointId[]) {
        expect(dist(pts[id]!, bp[id]), id).toBeLessThan(1e-9);
      }
      const a = audit(pts, k);
      expect(a.worst.off).toBeLessThan(1e-9);
      expect(a.cornerA).toBeCloseTo(90, 9);
      expect(a.diagonalAD).toBeCloseTo(a.diagonalBC, 9);
      expect(a.laneAtLine).toBeCloseTo(COURT.lane, 9);
      expect(a.basketIn).toBeCloseTo(COURT.basket, 9);
    });
  }

  it('takes the crossing on the right side for every cross step', () => {
    const pts = perfectCourt(2);
    expect(pts.Q!.y).toBeGreaterThan(0);
    expect(pts.D!.x).toBeGreaterThan(25);
    expect(pts.H!.y).toBeGreaterThan(0);
    expect(pts.L3!.x).toBeLessThan(25);
    expect(pts.L4!.x).toBeGreaterThan(25);
  });

  it('follows a slipped stake instead of the blueprint', () => {
    const pts: Points = { A: { x: 0, y: 0 }, B: { x: 50, y: 0 }, P: { x: 4, y: 0 }, Q: { x: 0.02, y: 3 } };
    const c = intended(stepFor('C'), pts, 1)!;
    // The sideline is sighted through Q, so a sideways slip at Q is multiplied by 42/3.
    expect(c.x).toBeCloseTo(0.02 * 14, 2);
  });
});

describe('the crew', () => {
  it('drives a stake within its slip', () => {
    const rand = rng(7);
    for (let i = 0; i < 500; i++) {
      const p = slipped({ x: 10, y: 10 }, 1 / 48, rand);
      expect(dist(p, { x: 10, y: 10 })).toBeLessThanOrEqual(1 / 48 + 1e-12);
    }
  });

  it('replays the same luck from the same seed', () => {
    const a = rng(42);
    const b = rng(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('predicts how far the sideline can swing for each triangle', () => {
    const small = sidelineSwing(1, 1 / 48);
    expect(small.farEnd * 12).toBeCloseTo(3.5, 1);
    expect(small.minutes).toBeCloseTo(23.9, 1);
    const big = sidelineSwing(5, 1 / 48);
    expect(big.farEnd * 12).toBeCloseTo(0.7, 1);
  });
});

describe('the diagonal check', () => {
  it('recovers the corner angle from the two diagonals', () => {
    const eps = (20 / 60) * (Math.PI / 180); // 20′ wide
    const B = { x: COURT.width, y: 0 };
    const C = { x: -COURT.length * Math.sin(eps), y: COURT.length * Math.cos(eps) };
    const D = { x: B.x + C.x, y: B.y + C.y };
    const ad = Math.hypot(D.x, D.y);
    const bc = dist(B, C);
    expect(bc).toBeGreaterThan(ad);
    expect(cornerFromDiagonals(ad, bc)).toBeCloseTo(20, 1);
  });
});
