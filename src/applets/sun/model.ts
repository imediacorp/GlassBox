/**
 * The sun, a stake and its shadow.
 *
 * Ground coordinates are in feet with x pointing east and y pointing north,
 * the stake at the origin. Times are sun time in hours: 12 is when the sun is
 * highest, whatever the clock says. Latitude is degrees, north positive.
 */

export interface Vec {
  x: number;
  y: number;
}

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

/** The stake: a four-foot pole, plumb. A broom handle does the job. */
export const STAKE = 4;

/** The sun's disc is about 0.53° across, so every shadow edge is a little blurred. */
export const SUN_DIAMETER = 0.533 * RAD;

/**
 * The sun's declination (radians) on a given day of the year (1 = 1 January)
 * at a given sun time. Spencer's series: good to a few arc-minutes, and it
 * moves smoothly through the day, which is what the method has to live with.
 */
export function declination(day: number, hour = 12): number {
  const g = ((2 * Math.PI) / 365) * (day - 1 + (hour - 12) / 24);
  return (
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g)
  );
}

export interface Sun {
  /** Unit vector toward the sun: east, north, up. */
  e: number;
  n: number;
  u: number;
  /** Degrees above the horizon. */
  altitude: number;
  /** Degrees clockwise from true north. */
  azimuth: number;
}

export function sunAt(lat: number, day: number, hour: number): Sun {
  const phi = lat * RAD;
  const d = declination(day, hour);
  const h = (hour - 12) * 15 * RAD;
  const e = -Math.cos(d) * Math.sin(h);
  const n = Math.cos(phi) * Math.sin(d) - Math.sin(phi) * Math.cos(d) * Math.cos(h);
  const u = Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(h);
  return { e, n, u, altitude: Math.asin(u) * DEG, azimuth: (Math.atan2(e, n) * DEG + 360) % 360 };
}

/** Where the tip of the stake's shadow falls, or null with the sun down. */
export function shadowTip(lat: number, day: number, hour: number, stake = STAKE): Vec | null {
  const s = sunAt(lat, day, hour);
  if (s.u <= 0) return null;
  return { x: (-stake * s.e) / s.u, y: (-stake * s.n) / s.u };
}

/** Sunrise and sunset, sun time, from the noon declination. Null for polar day or night. */
export function daylight(lat: number, day: number): { rise: number; set: number } | null {
  const c = -Math.tan(lat * RAD) * Math.tan(declination(day));
  if (c <= -1 || c >= 1) return null;
  const h0 = (Math.acos(c) * DEG) / 15;
  return { rise: 12 - h0, set: 12 + h0 };
}

/**
 * At noon the sun stands |latitude − declination| from overhead, so the shadow
 * is stake × tan of that angle. Returns the angle in degrees and the length.
 */
export function noonShadow(lat: number, day: number, stake = STAKE): { zenith: number; length: number } {
  const zenith = Math.abs(lat - declination(day) * DEG);
  return { zenith, length: stake * Math.tan(zenith * RAD) };
}

export const len = (v: Vec) => Math.hypot(v.x, v.y);

/**
 * The afternoon moment the shadow tip comes back out to the circle of the
 * morning mark. Shadows shorten toward noon and lengthen after it, so
 * bisection between noon and sunset finds it.
 */
export function crossingTime(lat: number, day: number, radius: number, stake = STAKE): number | null {
  const dl = daylight(lat, day);
  let lo = 12;
  let hi = dl ? dl.set - 0.01 : 18;
  const r = (t: number) => {
    const tip = shadowTip(lat, day, t, stake);
    return tip ? len(tip) : Infinity;
  };
  if (r(lo) > radius || r(hi) < radius) return null;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (r(mid) < radius) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Bearing of a direction on the ground, degrees clockwise from true north, −180 to 180. */
export function bearingOf(v: Vec): number {
  return Math.atan2(v.x, v.y) * DEG;
}

/**
 * The equal-shadow method. The morning mark and the afternoon mark lie at the
 * same distance from the stake, mirror images about the north–south line, so
 * the line through the stake and the point halfway between them runs north–south.
 * Returns the bearing (from true north) of that line's northward end.
 */
export function foundNorth(morning: Vec, afternoon: Vec): number {
  const mid = { x: (morning.x + afternoon.x) / 2, y: (morning.y + afternoon.y) / 2 };
  // The marks run west to east; north is a quarter turn anticlockwise from that.
  const east = { x: afternoon.x - morning.x, y: afternoon.y - morning.y };
  const north = { x: -east.y, y: east.x };
  const sign = mid.x * north.x + mid.y * north.y >= 0 ? 1 : -1;
  return bearingOf({ x: sign * mid.x, y: sign * mid.y });
}

/** The fuzzy band at the shadow's tip: the shadow's length times the sun's width. */
export function penumbra(shadowLength: number): number {
  return shadowLength * SUN_DIAMETER;
}

/** Where someone marks a blurred shadow tip: somewhere along the shadow, inside the blur. */
export function markTip(tip: Vec, rand: () => number): Vec {
  const l = len(tip);
  const off = (rand() - 0.5) * penumbra(l);
  return { x: tip.x * (1 + off / l), y: tip.y * (1 + off / l) };
}

// ------------------------------------------------------------------ glare

/** A shooter looks up at the rim at about this angle. */
export const SIGHT_ELEVATION = 8;
/** Sun within this many degrees of the line of sight is in your eyes. */
export const GLARE_CONE = 20;
const GLARE_COS = Math.cos(GLARE_CONE * RAD);
const SAMPLE_MIN = 4;

function sightVector(bearing: number) {
  const b = bearing * RAD;
  const el = SIGHT_ELEVATION * RAD;
  return { e: Math.sin(b) * Math.cos(el), n: Math.cos(b) * Math.cos(el), u: Math.sin(el) };
}

/** Sun positions through the day, every few minutes, while it's up. */
export function dayPath(lat: number, day: number): Sun[] {
  const out: Sun[] = [];
  for (let m = 0; m < 24 * 60; m += SAMPLE_MIN) {
    const s = sunAt(lat, day, m / 60);
    if (s.u > 0) out.push(s);
  }
  return out;
}

export interface Glare {
  /** Minutes the sun is in the eyes of someone shooting at the hoop at the bearing's end. */
  ahead: number;
  /** ...and at the other end. */
  behind: number;
  /** Minutes someone, at either end, is shooting into the sun. */
  either: number;
}

/** Glare on a court whose long axis runs along `bearing` (degrees from true north). */
export function glareFor(path: Sun[], bearing: number): Glare {
  const a = sightVector(bearing);
  const b = sightVector(bearing + 180);
  let ahead = 0;
  let behind = 0;
  let either = 0;
  for (const s of path) {
    const inA = s.e * a.e + s.n * a.n + s.u * a.u > GLARE_COS;
    const inB = s.e * b.e + s.n * b.n + s.u * b.u > GLARE_COS;
    if (inA) ahead += SAMPLE_MIN;
    if (inB) behind += SAMPLE_MIN;
    if (inA || inB) either += SAMPLE_MIN;
  }
  return { ahead, behind, either };
}

export const BEARINGS = Array.from({ length: 91 }, (_, i) => i * 2);

/** Glare minutes for every court bearing 0°–180°, on one day and averaged over the year. */
export function glareCurves(lat: number, day: number): { today: number[]; year: number[] } {
  const path = dayPath(lat, day);
  const today = BEARINGS.map((b) => glareFor(path, b).either);
  const year = BEARINGS.map(() => 0);
  const days = Array.from({ length: 52 }, (_, i) => 4 + i * 7);
  for (const d of days) {
    const p = dayPath(lat, d);
    BEARINGS.forEach((b, i) => (year[i]! += glareFor(p, b).either / days.length));
  }
  return { today, year };
}

// ------------------------------------------------------------------ words

/** 9.4 -> "9:24" */
export function clock(hour: number): string {
  let m = Math.round(hour * 60);
  const h = Math.floor(m / 60);
  m -= h * 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Day of the (non-leap) year -> "21 Jun". */
export function dateOf(day: number): string {
  let d = Math.round(day);
  for (let m = 0; m < 12; m++) {
    if (d <= LENGTHS[m]!) return `${d} ${MONTHS[m]}`;
    d -= LENGTHS[m]!;
  }
  return `31 Dec`;
}

/** 40 -> "40° N" */
export function latitude(lat: number): string {
  return lat === 0 ? '0°' : `${Math.abs(lat)}° ${lat > 0 ? 'N' : 'S'}`;
}

/** Degrees as 23° 26′, always positive. */
export function degMin(deg: number): string {
  let d = Math.floor(Math.abs(deg));
  let m = Math.round((Math.abs(deg) - d) * 60);
  if (m === 60) {
    d += 1;
    m = 0;
  }
  return `${d}° ${m}′`;
}

/** A bearing off true north in words: "3° 12′ east of north". */
export function offNorth(deg: number): string {
  const r = Math.round(Math.abs(deg) * 60);
  if (r === 0) return 'dead on true north';
  return `${degMin(deg)} ${deg > 0 ? 'east' : 'west'} of north`;
}
