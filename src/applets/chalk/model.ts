/**
 * Laying out a half court with nothing but tapes, stakes, chalk and a cord.
 *
 * Coordinates are in feet: x runs along the baseline (the fence) from corner A,
 * y runs into the court. Every point is found the way a crew finds it: one tape
 * pulled along a line, or two tapes from two known points crossing.
 */

export interface Vec {
  x: number;
  y: number;
}

/**
 * Half-court markings, in feet. These follow common US high-school markings;
 * change them here for another league.
 */
export const COURT = {
  /** Baseline, sideline to sideline. */
  width: 50,
  /** Baseline to the half-court line. */
  length: 42,
  /** Width of the lane (the key). */
  lane: 12,
  /** Baseline to the free-throw line. */
  freeThrow: 19,
  /** Baseline to the centre of the basket. */
  basket: 5.25,
  /** Radius of the free-throw circle. */
  circle: 6,
  /** Radius of the 3-point arc, from the centre of the basket. */
  three: 19.75,
} as const;

export type PointId = 'A' | 'B' | 'P' | 'Q' | 'C' | 'D' | 'H' | 'F' | 'L1' | 'L2' | 'L3' | 'L4';
export type Points = Partial<Record<PointId, Vec>>;

/** The right-angle triangle, scaled: legs 3k and 4k, hypotenuse 5k. */
export interface Triangle {
  k: number;
  label: string;
}

export const TRIANGLES: readonly Triangle[] = [
  { k: 1, label: '3-4-5 ft' },
  { k: 2, label: '6-8-10 ft' },
  { k: 5, label: '15-20-25 ft' },
];

/** How far a stake can land from where it was held, in feet. */
export const CREWS = [
  { id: 'careful', name: 'Careful crew', slip: 1 / 96, label: '⅛″' },
  { id: 'steady', name: 'Steady crew', slip: 1 / 48, label: '¼″' },
  { id: 'playground', name: 'Playground crew', slip: 1 / 24, label: '½″' },
] as const;

export interface Tape {
  from: PointId;
  length: (k: number) => number;
}

/** Which of two crossing points to take: the one on the same side as `toward`, or the side away from `away`. */
export type Side = { toward: PointId | 'fence' } | { away: PointId | 'fence' };

export type Step =
  | {
      kind: 'along';
      id: PointId;
      title: string;
      how: string;
      /** The tape runs from here... */
      from: PointId;
      /** ...toward this point (or along the fence). */
      toward: PointId | 'fence';
      length: (k: number) => number;
    }
  | { kind: 'cross'; id: PointId; title: string; how: string; tapes: [Tape, Tape]; side: Side }
  | { kind: 'triangle' }
  | { kind: 'diagonals' }
  | { kind: 'swing'; id: 'circle' | 'arc'; title: string; how: string; center: PointId; radius: number }
  | { kind: 'audit' };

const half = COURT.width / 2;
const toBasket = Math.hypot(half, COURT.basket);
const toFreeThrow = Math.hypot(half, COURT.freeThrow);
const laneEdge = half - COURT.lane / 2;

export const STEPS: readonly Step[] = [
  {
    kind: 'along',
    id: 'B',
    title: 'Stake the far corner',
    how: `Corner A is staked against the fence. Run the tape along the fence and drive stake B at ${COURT.width} ft. The chalk line between them is the baseline.`,
    from: 'A',
    toward: 'fence',
    length: () => COURT.width,
  },
  { kind: 'triangle' },
  {
    kind: 'along',
    id: 'P',
    title: 'Mark the long leg',
    how: 'Along the baseline from A, mark the long leg of the triangle.',
    from: 'A',
    toward: 'B',
    length: (k) => 4 * k,
  },
  {
    kind: 'cross',
    id: 'Q',
    title: 'Raise the right angle',
    how: 'One tape from A at the short leg, one from P at the hypotenuse. Where they meet, the corner at A is square.',
    tapes: [
      { from: 'A', length: (k) => 3 * k },
      { from: 'P', length: (k) => 5 * k },
    ],
    side: { away: 'fence' },
  },
  {
    kind: 'along',
    id: 'C',
    title: 'Run out the sideline',
    how: `Sight from A through Q and run the tape out to ${COURT.length} ft for the half-court corner.`,
    from: 'A',
    toward: 'Q',
    length: () => COURT.length,
  },
  {
    kind: 'cross',
    id: 'D',
    title: 'Close the rectangle',
    how: `The last corner is ${COURT.length} ft from B and ${COURT.width} ft from C. Opposite sides equal makes a parallelogram; only the diagonals can say if it's square.`,
    tapes: [
      { from: 'B', length: () => COURT.length },
      { from: 'C', length: () => COURT.width },
    ],
    side: { away: 'A' },
  },
  { kind: 'diagonals' },
  {
    kind: 'cross',
    id: 'H',
    title: 'Find the basket',
    how: `Equal tapes from both corners land on the centre line. At ${fmt(toBasket)} from each, the point is ${fmt(COURT.basket)} in from the baseline: the centre of the basket.`,
    tapes: [
      { from: 'A', length: () => toBasket },
      { from: 'B', length: () => toBasket },
    ],
    side: { away: 'fence' },
  },
  {
    kind: 'cross',
    id: 'F',
    title: 'Find the free-throw line',
    how: `The same trick, with longer tapes: ${fmt(toFreeThrow)} from each corner puts you ${COURT.freeThrow} ft out, at the centre of the free-throw line.`,
    tapes: [
      { from: 'A', length: () => toFreeThrow },
      { from: 'B', length: () => toFreeThrow },
    ],
    side: { away: 'fence' },
  },
  {
    kind: 'along',
    id: 'L1',
    title: 'Mark the lane on the baseline',
    how: `The lane is ${COURT.lane} ft wide, centred: ${laneEdge} ft in from A.`,
    from: 'A',
    toward: 'B',
    length: () => laneEdge,
  },
  {
    kind: 'along',
    id: 'L2',
    title: '…and from the other corner',
    how: `${laneEdge} ft in from B.`,
    from: 'B',
    toward: 'A',
    length: () => laneEdge,
  },
  {
    kind: 'cross',
    id: 'L3',
    title: 'Square the lane',
    how: `Up from the lane mark ${COURT.freeThrow} ft, and ${COURT.lane / 2} ft from the free-throw centre.`,
    tapes: [
      { from: 'L1', length: () => COURT.freeThrow },
      { from: 'F', length: () => COURT.lane / 2 },
    ],
    side: { toward: 'A' },
  },
  {
    kind: 'cross',
    id: 'L4',
    title: '…and the other side',
    how: `The same from the other lane mark.`,
    tapes: [
      { from: 'L2', length: () => COURT.freeThrow },
      { from: 'F', length: () => COURT.lane / 2 },
    ],
    side: { toward: 'B' },
  },
  {
    kind: 'swing',
    id: 'circle',
    title: 'Swing the free-throw circle',
    how: `Tie a ${COURT.circle} ft cord to the stake at the free-throw centre and walk the chalk round.`,
    center: 'F',
    radius: COURT.circle,
  },
  {
    kind: 'swing',
    id: 'arc',
    title: 'Swing the 3-point arc',
    how: `A ${fmt(COURT.three)} cord from the basket stake, swung from one side to the other, then straight down to the baseline.`,
    center: 'H',
    radius: COURT.three,
  },
  { kind: 'audit' },
];

/** The ideal position of every point: the blueprint the audit compares against. */
export function blueprint(k: number): Record<PointId, Vec> {
  return {
    A: { x: 0, y: 0 },
    B: { x: COURT.width, y: 0 },
    P: { x: 4 * k, y: 0 },
    Q: { x: 0, y: 3 * k },
    C: { x: 0, y: COURT.length },
    D: { x: COURT.width, y: COURT.length },
    H: { x: half, y: COURT.basket },
    F: { x: half, y: COURT.freeThrow },
    L1: { x: laneEdge, y: 0 },
    L2: { x: COURT.width - laneEdge, y: 0 },
    L3: { x: laneEdge, y: COURT.freeThrow },
    L4: { x: COURT.width - laneEdge, y: COURT.freeThrow },
  };
}

// ------------------------------------------------------------------ geometry

export const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y });
export const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y });
export const mul = (a: Vec, s: number): Vec => ({ x: a.x * s, y: a.y * s });
export const dist = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
export const unit = (a: Vec): Vec => mul(a, 1 / Math.hypot(a.x, a.y));
/** z of the cross product: which side of a→b the point p lies on. */
export const side = (a: Vec, b: Vec, p: Vec) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);

/** Where two tapes, swung from c0 and c1, cross. Zero or two points. */
export function crossings(c0: Vec, r0: number, c1: Vec, r1: number): Vec[] {
  const d = dist(c0, c1);
  if (d === 0 || d > r0 + r1 || d < Math.abs(r0 - r1)) return [];
  const a = (r0 * r0 - r1 * r1 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, r0 * r0 - a * a));
  const u = unit(sub(c1, c0));
  const m = add(c0, mul(u, a));
  const n = { x: -u.y, y: u.x };
  return [add(m, mul(n, h)), add(m, mul(n, -h))];
}

/** A point on the fence side, used to tell "into the court" from "out of it". */
export const FENCE_SIDE: Vec = { x: COURT.width / 2, y: -10 };

const ref = (id: PointId | 'fence', pts: Points): Vec | undefined => (id === 'fence' ? FENCE_SIDE : pts[id]);

/** Unit direction of an `along` step's tape. */
export function alongDirection(step: Extract<Step, { kind: 'along' }>, pts: Points): Vec | null {
  if (step.toward === 'fence') return { x: 1, y: 0 };
  const from = pts[step.from];
  const to = pts[step.toward];
  return from && to ? unit(sub(to, from)) : null;
}

/**
 * Where this step's point would go if the crew's tapes were read and the stake
 * driven perfectly, given the points they have actually staked so far.
 */
export function intended(step: Step, pts: Points, k: number): Vec | null {
  if (step.kind === 'along') {
    const from = pts[step.from];
    const dir = alongDirection(step, pts);
    return from && dir ? add(from, mul(dir, step.length(k))) : null;
  }
  if (step.kind === 'cross') {
    const [t0, t1] = step.tapes;
    const c0 = pts[t0.from];
    const c1 = pts[t1.from];
    if (!c0 || !c1) return null;
    const both = crossings(c0, t0.length(k), c1, t1.length(k));
    if (both.length === 0) return null;
    const [p, q] = both as [Vec, Vec];
    const wantSign =
      'toward' in step.side
        ? Math.sign(side(c0, c1, ref(step.side.toward, pts)!))
        : -Math.sign(side(c0, c1, ref(step.side.away, pts)!));
    return Math.sign(side(c0, c1, p)) === wantSign ? p : q;
  }
  return null;
}

/** A stake never goes in exactly where it was held: up to `slip` feet in any direction. */
export function slipped(p: Vec, slip: number, rand: () => number = Math.random): Vec {
  const a = rand() * 2 * Math.PI;
  const r = slip * Math.sqrt(rand());
  return { x: p.x + r * Math.cos(a), y: p.y + r * Math.sin(a) };
}

/** Angle at `at` between rays to p and q, in degrees. */
export function angleAt(at: Vec, p: Vec, q: Vec): number {
  const u = sub(p, at);
  const v = sub(q, at);
  const c = (u.x * v.x + u.y * v.y) / (Math.hypot(u.x, u.y) * Math.hypot(v.x, v.y));
  return (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
}

/** Distance from p to the line through a and b. */
export function offLine(a: Vec, b: Vec, p: Vec): number {
  return Math.abs(side(a, b, p)) / dist(a, b);
}

/**
 * How far a stake slip at Q can swing the sideline: the slip across the short
 * leg tilts it by slip / (3k) radians, which grows along the full sideline.
 */
export function sidelineSwing(k: number, slip: number): { minutes: number; farEnd: number } {
  const angle = slip / (3 * k);
  return { minutes: (angle * 180 * 60) / Math.PI, farEnd: angle * COURT.length };
}

// ------------------------------------------------------------------ the audit

export interface PointError {
  id: PointId;
  name: string;
  /** Staked minus blueprint, feet. */
  dx: number;
  dy: number;
  off: number;
}

export interface Audit {
  points: PointError[];
  /** Corner A, degrees. */
  cornerA: number;
  diagonalAD: number;
  diagonalBC: number;
  /** Width of the lane at the free-throw line. */
  laneAtLine: number;
  /** Basket centre in from the baseline. */
  basketIn: number;
  worst: PointError;
}

const NAMES: Partial<Record<PointId, string>> = {
  B: 'Corner B',
  C: 'Half-court corner C',
  D: 'Half-court corner D',
  H: 'Basket centre',
  F: 'Free-throw centre',
  L1: 'Lane, baseline left',
  L2: 'Lane, baseline right',
  L3: 'Lane, free-throw left',
  L4: 'Lane, free-throw right',
};

export function audit(pts: Points, k: number): Audit {
  const bp = blueprint(k);
  const points: PointError[] = (Object.keys(NAMES) as PointId[])
    .filter((id) => pts[id])
    .map((id) => {
      const d = sub(pts[id]!, bp[id]);
      return { id, name: NAMES[id]!, dx: d.x, dy: d.y, off: Math.hypot(d.x, d.y) };
    });
  const { A, B, C, D, H, L3, L4 } = pts as Required<Points>;
  return {
    points,
    cornerA: angleAt(A, B, C),
    diagonalAD: dist(A, D),
    diagonalBC: dist(B, C),
    laneAtLine: dist(L3, L4),
    basketIn: offLine(A, B, H),
    worst: points.reduce((w, p) => (p.off > w.off ? p : w)),
  };
}

/** Feet as a tape reads them, to the nearest eighth of an inch: 25′ 6½″. */
export function fmt(feet: number): string {
  const eighths = Math.round(Math.abs(feet) * 96);
  const ft = Math.floor(eighths / 96);
  const inch = Math.floor((eighths % 96) / 8);
  const frac = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'][eighths % 8]!;
  const sign = feet < 0 && eighths > 0 ? '−' : '';
  const inches = inch || frac ? ` ${inch || ''}${frac}″` : '';
  return `${sign}${ft}′${inches}`;
}

/** A small distance in inches, to the nearest eighth: 3⅝″. */
export function fmtIn(feet: number, signed = false): string {
  const eighths = Math.round(Math.abs(feet) * 96);
  const inch = Math.floor(eighths / 8);
  const frac = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'][eighths % 8]!;
  const sign = eighths === 0 ? '' : feet < 0 ? '−' : signed ? '+' : '';
  return `${sign}${inch || !frac ? inch : ''}${frac}″`;
}

/** Angle in degrees as 90° 23′. */
export function fmtAngle(deg: number): string {
  let d = Math.floor(deg);
  let m = Math.round((deg - d) * 60);
  if (m === 60) {
    d += 1;
    m = 0;
  }
  return `${d}°\u00a0${m}′`;
}

/**
 * What the crew can work out from the two diagonals alone. For a W by L
 * parallelogram whose corner A is 90° + ε, BC − AD ≈ 2·W·L·ε / diagonal.
 * Returns ε in arc-minutes (positive: corner A is wider than square).
 */
export function cornerFromDiagonals(ad: number, bc: number): number {
  const diag = Math.hypot(COURT.width, COURT.length);
  const eps = ((bc - ad) * diag) / (2 * COURT.width * COURT.length);
  return (eps * 180 * 60) / Math.PI;
}

/** Closest point to p on the line of an `along` step. */
export function onAlong(step: Extract<Step, { kind: 'along' }>, pts: Points, p: Vec): Vec | null {
  const from = pts[step.from];
  const dir = alongDirection(step, pts);
  if (!from || !dir) return null;
  const t = Math.max(0, (p.x - from.x) * dir.x + (p.y - from.y) * dir.y);
  return add(from, mul(dir, t));
}

/** A small seeded random generator, so a link can replay the same crew's luck. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
