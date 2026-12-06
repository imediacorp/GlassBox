/**
 * Drawing the yard from above, the close-up of the shadow tip, and the court map.
 * Everything is drawn at the element's real pixel size so text stays true size.
 *
 * The yard is drawn the way you'd see it standing there: lined up with the
 * fence, not with true north, which you don't know yet.
 */
import { GLARE_CONE, SIGHT_ELEVATION, clock, len, penumbra, type Sun, type Vec } from './model';

const RAD = Math.PI / 180;
const n1 = (x: number) => x.toFixed(1);

export interface Mark {
  p: Vec;
  label: string;
}

export interface YardInput {
  w: number;
  h: number;
  /** Feet from the stake to the edge of the view. */
  R: number;
  /** Bearing of the yard's "up" (along the fence), degrees from true north. */
  fence: number;
  sun: Sun;
  tip: Vec | null;
  /** Earlier tip positions today, oldest first. */
  trail: Vec[];
  marks: Mark[];
  circle: number | null;
  /** The finished construction: the marks joined, halved, and the north line. */
  north: { m1: Vec; m2: Vec; bearing: number } | null;
  /** Show true north. */
  truth: boolean;
}

/** Ground (east, north) to the yard's own frame (right, up). */
function yardFrame(fence: number) {
  const f = fence * RAD;
  const up = { x: Math.sin(f), y: Math.cos(f) };
  const right = { x: Math.cos(f), y: -Math.sin(f) };
  return (p: Vec) => ({ x: p.x * right.x + p.y * right.y, y: p.x * up.x + p.y * up.y });
}

export function yardScale(w: number, h: number, R: number) {
  return (Math.min(w, h - 18) / 2 - 14) / R;
}

export function renderYard(v: YardInput): string {
  const { w, h } = v;
  const cx = w / 2;
  const cy = 18 + (h - 18) / 2;
  const s = yardScale(w, h, v.R);
  const toYard = yardFrame(v.fence);
  const sp = (p: Vec) => {
    const q = toYard(p);
    return { x: cx + q.x * s, y: cy - q.y * s };
  };
  const out: string[] = [];

  // The fence along the top.
  out.push(`<rect class="fence" x="0" y="0" width="${w}" height="14" fill="url(#pickets)"/>`);
  out.push(`<line class="fence-rail" x1="0" y1="14" x2="${w}" y2="14"/>`);
  out.push(`<text class="yard-note" x="8" y="28">the fence: the street calls this way north</text>`);
  out.push(`<text class="yard-note" x="${w - 8}" y="${h - 8}" text-anchor="end">1 ft</text>`);
  out.push(`<line class="scale-bar" x1="${n1(w - 8 - s)}" y1="${h - 20}" x2="${w - 8}" y2="${h - 20}"/>`);

  // The day's shadow tips so far: the curve a sundial is built on.
  for (const p of v.trail) {
    const q = sp(p);
    out.push(`<circle class="trail" cx="${n1(q.x)}" cy="${n1(q.y)}" r="1.6"/>`);
  }

  if (v.circle) {
    out.push(`<circle class="string" cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(v.circle * s)}"/>`);
  }

  if (v.north) {
    const a = sp(v.north.m1);
    const b = sp(v.north.m2);
    const mid = { x: (v.north.m1.x + v.north.m2.x) / 2, y: (v.north.m1.y + v.north.m2.y) / 2 };
    const m = sp(mid);
    out.push(`<line class="ew" x1="${n1(a.x)}" y1="${n1(a.y)}" x2="${n1(b.x)}" y2="${n1(b.y)}"/>`);
    out.push(`<circle class="mid" cx="${n1(m.x)}" cy="${n1(m.y)}" r="3.5"/>`);
    out.push(northLine(v.north.bearing, 'found-n', 'your N', sp, v.R, v.north.bearing < 0 ? 'left' : 'right'));
  }
  if (v.truth) out.push(northLine(0, 'true-n', 'true N', sp, v.R, (v.north?.bearing ?? 0) < 0 ? 'right' : 'left'));

  // The shadow, then the stake on top of it.
  if (v.tip) {
    const t = sp(v.tip);
    out.push(`<line class="shadow" x1="${n1(cx)}" y1="${n1(cy)}" x2="${n1(t.x)}" y2="${n1(t.y)}"/>`);
  }
  for (const mk of v.marks) out.push(cross(sp(mk.p), mk.label));
  out.push(`<circle class="stake" cx="${n1(cx)}" cy="${n1(cy)}" r="5"/>`);

  // Where the sun is: an arrow at the edge of the view.
  if (v.sun.u > 0) {
    const d = toYard({ x: v.sun.e, y: v.sun.n });
    const l = Math.hypot(d.x, d.y);
    const dx = d.x / l;
    const dy = -d.y / l;
    const k = Math.min((w / 2 - 18) / Math.abs(dx || 1e-9), ((h - 18) / 2 - 16) / Math.abs(dy || 1e-9));
    const sx = cx + dx * k;
    const sy = cy + dy * k;
    const rays = Array.from({ length: 8 }, (_, i) => {
      const a = (i * Math.PI) / 4;
      return `M${n1(sx + 8 * Math.cos(a))},${n1(sy + 8 * Math.sin(a))}L${n1(sx + 11 * Math.cos(a))},${n1(sy + 11 * Math.sin(a))}`;
    }).join('');
    out.push(`<g class="sun"><circle cx="${n1(sx)}" cy="${n1(sy)}" r="5.5"/><path d="${rays}"/></g>`);
  }

  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="The yard from above: the stake, its shadow, and your marks">
    <defs><pattern id="pickets" width="8" height="14" patternUnits="userSpaceOnUse"><rect x="1" y="0" width="5" height="14" rx="1.5" fill="#3a3f47"/></pattern></defs>
    ${out.join('')}</svg>`;
}

/** A north line through the stake, labelled on one side of it ('left' or 'right'). */
function northLine(bearing: number, cls: string, label: string, sp: (p: Vec) => Vec, R: number, at: 'left' | 'right'): string {
  const b = bearing * RAD;
  const far = { x: Math.sin(b) * R * 1.4, y: Math.cos(b) * R * 1.4 };
  const a = sp({ x: -far.x, y: -far.y });
  const z = sp(far);
  const lab = sp({ x: Math.sin(b) * R * 0.7, y: Math.cos(b) * R * 0.7 });
  const dx = at === 'left' ? -8 : 8;
  return `<line class="${cls}" x1="${n1(a.x)}" y1="${n1(a.y)}" x2="${n1(z.x)}" y2="${n1(z.y)}"/>
    <text class="${cls}-label" x="${n1(lab.x + dx)}" y="${n1(lab.y)}" text-anchor="${at === 'left' ? 'end' : 'start'}">${label}</text>`;
}

function cross(q: Vec, label: string): string {
  return `<g class="mark"><path d="M${n1(q.x - 5)},${n1(q.y - 5)}L${n1(q.x + 5)},${n1(q.y + 5)}M${n1(q.x - 5)},${n1(q.y + 5)}L${n1(q.x + 5)},${n1(q.y - 5)}"/><text x="${n1(q.x)}" y="${n1(q.y + 18)}" text-anchor="middle">${label}</text></g>`;
}

// ------------------------------------------------------------------ the close-up

/** Feet shown across the close-up. */
export const CLOSE_FT = 0.6;

/**
 * Right down at the shadow's tip: the shadow fades out over the blur the sun's
 * width makes, and the string circle runs past. Lined up with the shadow, tip at the centre.
 */
export function renderCloseup(size: number, tip: Vec, circle: number | null, marks: Mark[], fence: number): string {
  const s = size / CLOSE_FT;
  const c = size / 2;
  const toYard = yardFrame(fence);
  const sp = (p: Vec) => {
    const q = toYard({ x: p.x - tip.x, y: p.y - tip.y });
    return { x: c + q.x * s, y: c - q.y * s };
  };
  const L = len(tip);
  const u = { x: tip.x / L, y: tip.y / L };
  const pen = penumbra(L);
  const at = (d: number) => sp({ x: u.x * d, y: u.y * d });
  const a = at(L - CLOSE_FT);
  const g0 = at(L - pen / 2);
  const g1 = at(L + pen / 2);
  const band = s * (1.5 / 12); // a pole an inch and a half thick
  const out: string[] = [
    `<defs><linearGradient id="blur" gradientUnits="userSpaceOnUse" x1="${n1(g0.x)}" y1="${n1(g0.y)}" x2="${n1(g1.x)}" y2="${n1(g1.y)}">
      <stop offset="0" stop-color="#050607" stop-opacity="0.85"/><stop offset="1" stop-color="#050607" stop-opacity="0"/></linearGradient></defs>`,
    `<line x1="${n1(a.x)}" y1="${n1(a.y)}" x2="${n1(g1.x)}" y2="${n1(g1.y)}" stroke="url(#blur)" stroke-width="${n1(band)}"/>`,
  ];
  if (circle) {
    // The circle, as a polyline across the window.
    const steps = 40;
    const span = CLOSE_FT / circle;
    const mid = Math.atan2(tip.y, tip.x);
    let d = '';
    for (let i = 0; i <= steps; i++) {
      const t = mid - span + (2 * span * i) / steps;
      const q = sp({ x: circle * Math.cos(t), y: circle * Math.sin(t) });
      d += `${i ? 'L' : 'M'}${n1(q.x)},${n1(q.y)}`;
    }
    out.push(`<path class="close-string" d="${d}"/>`);
  }
  for (const m of marks) {
    const q = sp(m.p);
    if (Math.abs(q.x - c) < size && Math.abs(q.y - c) < size) out.push(cross(q, ''));
  }
  out.push(`<circle class="close-tip" cx="${c}" cy="${c}" r="3"/>`);
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Close-up of the shadow tip">${out.join('')}</svg>`;
}

// ------------------------------------------------------------------ the court map

export interface MapInput {
  size: number;
  /** Court long axis, degrees from true north. */
  bearing: number;
  /** Sun at each whole hour it's up. */
  hours: { hour: number; sun: Sun }[];
  /** Glare minutes today at the hoop on the bearing's end, and at the other. */
  ahead: number;
  behind: number;
  found: number | null;
  fence: number;
}

export function renderMap(m: MapInput): string {
  const S = m.size;
  const c = S / 2;
  const r = S / 2 - 32;
  const P = (az: number, rr: number) => ({ x: c + rr * Math.sin(az * RAD), y: c - rr * Math.cos(az * RAD) });
  const out: string[] = [`<circle class="ring" cx="${c}" cy="${c}" r="${r}"/>`];
  for (const [az, lab] of [
    [0, 'N'],
    [90, 'E'],
    [180, 'S'],
    [270, 'W'],
  ] as const) {
    const q = P(az, r + 20);
    out.push(`<text class="compass" x="${n1(q.x)}" y="${n1(q.y + 4)}" text-anchor="middle">${lab}</text>`);
  }
  const line = (az: number, cls: string) => {
    const a = P(az, r);
    const b = P(az + 180, r);
    return `<line class="${cls}" x1="${n1(a.x)}" y1="${n1(a.y)}" x2="${n1(b.x)}" y2="${n1(b.y)}"/>`;
  };
  out.push(line(m.fence, 'map-fence'));
  if (m.found !== null) out.push(line(m.found, 'map-found'));

  // The court: 94 by 50, scaled to sit inside the ring.
  const k = (r * 1.5) / 94;
  const hl = 47 * k;
  const hw = 25 * k;
  const b = m.bearing * RAD;
  const ax = { x: Math.sin(b), y: -Math.cos(b) };
  const px = { x: -ax.y, y: ax.x };
  const corner = (i: number, j: number) => ({ x: c + ax.x * hl * i + px.x * hw * j, y: c + ax.y * hl * i + px.y * hw * j });
  const pts = [corner(1, 1), corner(1, -1), corner(-1, -1), corner(-1, 1)];
  out.push(`<polygon class="map-court" points="${pts.map((p) => `${n1(p.x)},${n1(p.y)}`).join(' ')}"/>`);
  out.push(`<line class="map-mid" x1="${n1(c + px.x * hw)}" y1="${n1(c + px.y * hw)}" x2="${n1(c - px.x * hw)}" y2="${n1(c - px.y * hw)}"/>`);
  for (const [dir, mins] of [
    [1, m.ahead],
    [-1, m.behind],
  ] as const) {
    const hoop = { x: c + ax.x * (hl - 6) * dir, y: c + ax.y * (hl - 6) * dir };
    out.push(`<circle class="map-hoop${mins > 0 ? ' glare' : ''}" cx="${n1(hoop.x)}" cy="${n1(hoop.y)}" r="${mins > 0 ? 6 : 4}"/>`);
    const lab = { x: c + ax.x * (hl + 12) * dir, y: c + ax.y * (hl + 12) * dir };
    out.push(
      `<text class="map-glare" x="${n1(lab.x)}" y="${n1(lab.y + 4)}" text-anchor="middle">${mins > 0 ? `${Math.round(mins)} min` : 'clear'}</text>`,
    );
  }

  // The sun at each hour: filled when it's low enough to get in a shooter's eyes.
  const low = SIGHT_ELEVATION + GLARE_CONE;
  for (const { hour, sun } of m.hours) {
    const q = P(sun.azimuth, r);
    const isLow = sun.altitude < low;
    out.push(`<circle class="map-sun${isLow ? ' low' : ''}" cx="${n1(q.x)}" cy="${n1(q.y)}" r="4.5"><title>${clock(hour)}: sun ${Math.round(sun.altitude)}° up</title></circle>`);
    if (hour % 3 === 0) {
      const t = P(sun.azimuth, r - 14);
      out.push(`<text class="map-hour" x="${n1(t.x)}" y="${n1(t.y + 3)}" text-anchor="middle">${hour}</text>`);
    }
  }
  return `<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" role="img" aria-label="The court on a compass, with the sun at each hour of the day">${out.join('')}</svg>`;
}
