/**
 * Drawing the yard: a top-down patch of asphalt with the fence along the bottom,
 * the stakes, the tapes, the chalk, and (for the audit) the blueprint.
 *
 * Everything is drawn at the element's real pixel width so text stays true size.
 */
import {
  COURT,
  add,
  blueprint,
  dist,
  fmt,
  mul,
  sub,
  unit,
  type PointId,
  type Points,
  type Vec,
} from './model';

const X0 = -3;
const X1 = 53;
const Y0 = -3.2;
const Y1 = 45.5;

export interface View {
  /** Pixels per foot. */
  s: number;
  w: number;
  h: number;
}

export function makeView(width: number): View {
  const s = width / (X1 - X0);
  return { s, w: width, h: Math.round((Y1 - Y0) * s) };
}

export const toScreen = (v: View, p: Vec): Vec => ({ x: (p.x - X0) * v.s, y: (Y1 - p.y) * v.s });
export const toCourt = (v: View, x: number, y: number): Vec => ({ x: x / v.s + X0, y: Y1 - y / v.s });

const n2 = (x: number) => x.toFixed(1);
const pt = (v: View, p: Vec) => {
  const q = toScreen(v, p);
  return `${n2(q.x)},${n2(q.y)}`;
};
const line = (v: View, a: Vec, b: Vec, cls: string) => {
  const p = toScreen(v, a);
  const q = toScreen(v, b);
  return `<line class="${cls}" x1="${n2(p.x)}" y1="${n2(p.y)}" x2="${n2(q.x)}" y2="${n2(q.y)}"/>`;
};

/** Polyline round a centre, from angle t0 to t1 (radians, measured from the baseline direction u). */
function arcPath(v: View, c: Vec, r: number, u: Vec, t0: number, t1: number): string {
  const n = { x: -u.y, y: u.x };
  const steps = Math.max(2, Math.ceil((Math.abs(t1 - t0) / (2 * Math.PI)) * 120));
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const t = t0 + ((t1 - t0) * i) / steps;
    const p = add(c, add(mul(u, r * Math.cos(t)), mul(n, r * Math.sin(t))));
    d += `${i === 0 ? 'M' : 'L'}${pt(v, p)}`;
  }
  return d;
}

export interface TapeDraw {
  from: Vec;
  fromId: PointId;
  target: number;
}

export interface Scene {
  pts: Points;
  /** The stake being placed: where it is held, and the tapes running to it. */
  active?: {
    id: PointId;
    held: Vec;
    tapes: TapeDraw[];
    /** For a step sighted along a line: the line to stay on. */
    sight?: { from: Vec; dir: Vec };
    /** Where the tape marks cross, for the faint target arcs. */
    near: Vec | null;
  };
  /** How far round each cord has been swung, 0 to 1. */
  swing: { circle: number; arc: number };
  /** Show the blueprint and the errors, magnified. */
  audit?: { k: number; mag: number; ids: PointId[] };
  /** Show the triangle's construction lines. */
  triangle: boolean;
}

const LABEL_AT: Partial<Record<PointId, [number, number, 'start' | 'end' | 'middle']>> = {
  A: [-8, 16, 'end'],
  B: [8, 16, 'start'],
  C: [-8, -8, 'end'],
  D: [8, -8, 'start'],
  P: [0, 18, 'middle'],
  Q: [-9, 4, 'end'],
  H: [9, 4, 'start'],
  F: [9, -6, 'start'],
  L1: [0, 18, 'middle'],
  L2: [0, 18, 'middle'],
  L3: [-9, -6, 'end'],
  L4: [9, -6, 'start'],
};

/** Baseline direction, from the stakes actually in the ground. */
function baseline(pts: Points): Vec {
  return pts.A && pts.B ? unit(sub(pts.B, pts.A)) : { x: 1, y: 0 };
}

function chalk(v: View, pts: Points, swing: Scene['swing']): string {
  const { A, B, C, D, H, F, L1, L2, L3, L4 } = pts;
  const out: string[] = [];
  if (A && B) out.push(line(v, A, B, 'chalk'));
  if (A && C) out.push(line(v, A, C, 'chalk'));
  if (C && D) out.push(line(v, C, D, 'chalk'));
  if (B && D) out.push(line(v, B, D, 'chalk'));
  if (L1 && L3) out.push(line(v, L1, L3, 'chalk'));
  if (L2 && L4) out.push(line(v, L2, L4, 'chalk'));
  if (L3 && L4) out.push(line(v, L3, L4, 'chalk'));
  const u = baseline(pts);
  if (F && swing.circle > 0) {
    const end = 2 * Math.PI * swing.circle;
    out.push(`<path class="chalk" d="${arcPath(v, F, COURT.circle, u, 0, Math.min(end, Math.PI))}"/>`);
    if (end > Math.PI) out.push(`<path class="chalk dashed" d="${arcPath(v, F, COURT.circle, u, Math.PI, end)}"/>`);
  }
  if (H && swing.arc > 0) {
    out.push(`<path class="chalk" d="${arcPath(v, H, COURT.three, u, 0, Math.PI * swing.arc)}"/>`);
    if (swing.arc >= 1 && A && B) {
      // Straight down from each end of the arc to the baseline.
      for (const t of [0, Math.PI]) {
        const end = add(H, mul(u, COURT.three * Math.cos(t)));
        const down = { x: u.y, y: -u.x };
        const toBase = (end.x - A.x) * -down.x + (end.y - A.y) * -down.y;
        out.push(line(v, end, add(end, mul(down, toBase)), 'chalk'));
      }
    }
  }
  return `<g class="chalk-lines" filter="url(#chalky)">${out.join('')}</g>`;
}

function blueprintLines(v: View, k: number): string {
  const bp = blueprint(k);
  const u = { x: 1, y: 0 };
  const out = [
    line(v, bp.A, bp.B, 'bp'),
    line(v, bp.A, bp.C, 'bp'),
    line(v, bp.C, bp.D, 'bp'),
    line(v, bp.B, bp.D, 'bp'),
    line(v, bp.L1, bp.L3, 'bp'),
    line(v, bp.L2, bp.L4, 'bp'),
    line(v, bp.L3, bp.L4, 'bp'),
    `<path class="bp" d="${arcPath(v, bp.F, COURT.circle, u, 0, 2 * Math.PI)}"/>`,
    `<path class="bp" d="${arcPath(v, bp.H, COURT.three, u, 0, Math.PI)}"/>`,
    line(v, { x: bp.H.x + COURT.three, y: bp.H.y }, { x: bp.H.x + COURT.three, y: 0 }, 'bp'),
    line(v, { x: bp.H.x - COURT.three, y: bp.H.y }, { x: bp.H.x - COURT.three, y: 0 }, 'bp'),
  ];
  return out.join('');
}

function stake(v: View, id: PointId, p: Vec, construction: boolean): string {
  const q = toScreen(v, p);
  const [dx, dy, anchor] = LABEL_AT[id] ?? [9, -6, 'start'];
  const mark = construction
    ? `<path class="cross" d="M${n2(q.x - 4)},${n2(q.y - 4)}L${n2(q.x + 4)},${n2(q.y + 4)}M${n2(q.x - 4)},${n2(q.y + 4)}L${n2(q.x + 4)},${n2(q.y - 4)}"/>`
    : `<circle class="stake" cx="${n2(q.x)}" cy="${n2(q.y)}" r="4.5"/>`;
  return `<g>${mark}<text class="stake-label" x="${n2(q.x + dx)}" y="${n2(q.y + dy)}" text-anchor="${anchor}">${id}</text><title>${id}: ${fmt(p.x)} along, ${fmt(p.y)} out</title></g>`;
}

function fence(v: View): string {
  const top = toScreen(v, { x: X0, y: -0.35 }).y;
  const bottom = v.h;
  return `<rect class="fence" x="0" y="${n2(top)}" width="${v.w}" height="${n2(bottom - top)}" fill="url(#chainlink)"/>
    <line class="fence-rail" x1="0" y1="${n2(top)}" x2="${v.w}" y2="${n2(top)}"/>
    <text class="fence-label" x="${n2(v.w / 2)}" y="${n2(bottom - 4)}" text-anchor="middle">fence</text>`;
}

function tapes(v: View, a: NonNullable<Scene['active']>): string {
  const out: string[] = [];
  if (a.sight) {
    const far = add(a.sight.from, mul(a.sight.dir, 54));
    out.push(line(v, a.sight.from, far, 'sight'));
  }
  for (const t of a.tapes) {
    // The faint arc where this tape's mark falls, around the crossing.
    if (a.near && !a.sight) {
      const c = toScreen(v, t.from);
      const r = t.target * v.s;
      const mid = Math.atan2(-(a.near.y - t.from.y), a.near.x - t.from.x);
      const span = Math.min(Math.PI / 2, 3 / t.target);
      const p0 = { x: c.x + r * Math.cos(mid - span), y: c.y + r * Math.sin(mid - span) };
      const p1 = { x: c.x + r * Math.cos(mid + span), y: c.y + r * Math.sin(mid + span) };
      out.push(
        `<path class="target-arc" d="M${n2(p0.x)},${n2(p0.y)}A${n2(r)},${n2(r)} 0 0 1 ${n2(p1.x)},${n2(p1.y)}"/>`,
      );
    }
    if (a.sight) {
      // The mark on the line where the stake should go.
      const m = add(a.sight.from, mul(a.sight.dir, t.target));
      const nrm = { x: -a.sight.dir.y, y: a.sight.dir.x };
      out.push(line(v, add(m, mul(nrm, 6 / v.s)), add(m, mul(nrm, -6 / v.s)), 'target-tick'));
    }
    out.push(line(v, t.from, a.held, 'tape'));
    const len = dist(t.from, a.held);
    if (len * v.s < 70) continue; // too short to label without crowding the stake
    const mid = toScreen(v, add(t.from, mul(sub(a.held, t.from), 0.55)));
    out.push(`<text class="tape-label" x="${n2(mid.x)}" y="${n2(mid.y - 5)}" text-anchor="middle">${fmt(len)}</text>`);
  }
  return out.join('');
}

function errors(v: View, pts: Points, au: NonNullable<Scene['audit']>): string {
  const bp = blueprint(au.k);
  const out: string[] = [];
  for (const id of au.ids) {
    const p = pts[id];
    if (!p) continue;
    const b = toScreen(v, bp[id]);
    const tip = toScreen(v, add(bp[id], mul(sub(p, bp[id]), au.mag)));
    const long = Math.hypot(tip.x - b.x, tip.y - b.y) > 3;
    if (long) out.push(`<line class="err" x1="${n2(b.x)}" y1="${n2(b.y)}" x2="${n2(tip.x)}" y2="${n2(tip.y)}" marker-end="url(#arrow)"/>`);
    out.push(`<circle class="bp-dot" cx="${n2(b.x)}" cy="${n2(b.y)}" r="3.5"/>`);
  }
  return out.join('');
}

const DEFS = `<defs>
  <filter id="chalky" x="-5%" y="-5%" width="110%" height="110%">
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed="3" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6"/>
  </filter>
  <pattern id="chainlink" width="9" height="9" patternUnits="userSpaceOnUse">
    <path d="M0,0L9,9M9,0L0,9" stroke="#4a4f57" stroke-width="1"/>
  </pattern>
  <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
    <path d="M0,1L9,5L0,9z" fill="var(--rim)"/>
  </marker>
</defs>`;

export function renderCourt(v: View, scene: Scene): string {
  const { pts } = scene;
  const parts: string[] = [DEFS, fence(v)];
  if (scene.triangle && pts.A && pts.P && pts.Q) {
    parts.push(line(v, pts.A, pts.P, 'tri'), line(v, pts.P, pts.Q, 'tri'), line(v, pts.A, pts.Q, 'tri'));
  }
  parts.push(chalk(v, pts, scene.swing));
  // The blueprint goes over the chalk, dashed, so both show where they agree.
  if (scene.audit) parts.push(`<g class="bp-lines">${blueprintLines(v, scene.audit.k)}</g>`);
  if (scene.audit) parts.push(errors(v, pts, scene.audit));
  if (scene.active) parts.push(tapes(v, scene.active));
  for (const id of Object.keys(pts) as PointId[]) {
    if (scene.active?.id === id) continue;
    parts.push(stake(v, id, pts[id]!, id === 'P' || id === 'Q'));
  }
  if (scene.active) {
    const q = toScreen(v, scene.active.held);
    parts.push(
      `<g class="pin"><circle class="pin-halo" cx="${n2(q.x)}" cy="${n2(q.y)}" r="14"/><circle class="pin-ring" cx="${n2(q.x)}" cy="${n2(q.y)}" r="6"/><text class="stake-label active" x="${n2(q.x + 10)}" y="${n2(q.y - 10)}">${scene.active.id}</text></g>`,
    );
  }
  return `<svg width="${v.w}" height="${v.h}" viewBox="0 0 ${v.w} ${v.h}" role="img" aria-label="The yard, from above">${parts.join('')}</svg>`;
}

// ------------------------------------------------------------------ the loupe

/** Feet shown across the loupe. */
export const LOUPE_FT = 1.2;

/**
 * A close-up of the stake: the tape ends with their inch marks, and the mark
 * each tape should be read at, in red. When the red marks sit on the pin, the
 * tapes read true.
 */
export function renderLoupe(size: number, held: Vec, tapeList: TapeDraw[]): string {
  const s = size / LOUPE_FT;
  const c = size / 2;
  const sp = (p: Vec) => ({ x: c + (p.x - held.x) * s, y: c - (p.y - held.y) * s });
  const out: string[] = [];
  const band = s / 12; // a tape one inch wide
  for (const t of tapeList) {
    const d = dist(t.from, held);
    const u = d > 1e-9 ? unit(sub(held, t.from)) : { x: 1, y: 0 };
    const nrm = { x: -u.y, y: u.x };
    const p0 = sp(add(t.from, mul(u, Math.max(0, d - LOUPE_FT))));
    const p1 = sp(add(t.from, mul(u, d + LOUPE_FT * 0.6)));
    out.push(
      `<line class="loupe-tape" x1="${n2(p0.x)}" y1="${n2(p0.y)}" x2="${n2(p1.x)}" y2="${n2(p1.y)}" stroke-width="${n2(band)}"/>`,
    );
    const from = Math.max(0, Math.floor((d - LOUPE_FT) * 24));
    const to = Math.ceil((d + LOUPE_FT) * 24);
    for (let h = from; h <= to; h++) {
      const at = h / 24;
      const whole = h % 24 === 0;
      const len = whole ? band : h % 2 === 0 ? band * 0.55 : band * 0.3;
      const base = add(t.from, mul(u, at));
      const a = sp(add(base, mul(nrm, band / s / 2)));
      const b = sp(add(base, mul(nrm, band / s / 2 - len / s)));
      out.push(`<line class="loupe-tick" x1="${n2(a.x)}" y1="${n2(a.y)}" x2="${n2(b.x)}" y2="${n2(b.y)}"/>`);
      const inchMark = (h / 2) % 12;
      if (whole || (h % 4 === 0 && inchMark !== 0)) {
        const lab = sp(add(base, mul(nrm, -band / s / 2 - 8 / s)));
        out.push(
          `<text class="loupe-num${whole ? ' foot' : ''}" x="${n2(lab.x)}" y="${n2(lab.y + 3)}" text-anchor="middle">${whole ? `${h / 24}′` : inchMark}</text>`,
        );
      }
    }
    // The reading the tape should be held at.
    const m = add(t.from, mul(u, t.target));
    const a = sp(add(m, mul(nrm, band / s / 2 + 3 / s)));
    const b = sp(add(m, mul(nrm, -band / s / 2 - 3 / s)));
    out.push(`<line class="loupe-target" x1="${n2(a.x)}" y1="${n2(a.y)}" x2="${n2(b.x)}" y2="${n2(b.y)}"/>`);
  }
  out.push(
    `<circle class="loupe-pin" cx="${c}" cy="${c}" r="${n2(s / 48)}"/>`,
    `<path class="loupe-cross" d="M${c - 10},${c}H${c - 3}M${c + 3},${c}H${c + 10}M${c},${c - 10}V${c - 3}M${c},${c + 3}V${c + 10}"/>`,
  );
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Close-up of the stake and tape marks">${out.join('')}</svg>`;
}
