/**
 * The geometry and error budget behind the clinometer. Angles are in minutes
 * of arc (the tangent table's sub-step); lengths are in feet.
 */

export interface Instrument {
  id: string;
  name: string;
  /** Smallest graduation you can read, in minutes of arc. */
  graduation: number;
  /** How the reading is described, e.g. "to the nearest degree". */
  reads: string;
}

export const INSTRUMENTS: readonly Instrument[] = [
  { id: 'protractor', name: 'Protractor & plumb bob', graduation: 60, reads: 'to the nearest degree' },
  { id: 'half', name: 'Protractor, read carefully', graduation: 30, reads: 'to the nearest half degree' },
  { id: 'vernier', name: 'Clinometer with vernier', graduation: 10, reads: 'to the nearest 10 minutes' },
  { id: 'theodolite', name: 'Theodolite', graduation: 1, reads: 'to the nearest minute' },
];

export const REGULATION_RIM = 10;

export const rad = (minutes: number) => (minutes / 60) * (Math.PI / 180);
export const minutesOf = (radians: number) => (radians * 180 * 60) / Math.PI;

/** Height where the sight line from (baseline, eye) at `angle` crosses the plumb line. */
export function heightAt(baseline: number, eye: number, angle: number): number {
  return eye + baseline * Math.tan(rad(angle));
}

/** Angle (minutes) from the instrument up to a point `height` feet high on the plumb line. */
export function angleTo(baseline: number, eye: number, height: number): number {
  return minutesOf(Math.atan2(height - eye, baseline));
}

/** What the instrument shows: the angle rounded to its graduation. */
export function readInstrument(angle: number, graduation: number): number {
  return Math.round(angle / graduation) * graduation;
}

/**
 * Half a graduation of misreading, carried through to the height:
 *   δH = B · sec²θ · δθ
 * For a fixed height this is smallest at θ = 45°, i.e. standing as far away as the rim is high.
 */
export function heightUncertainty(baseline: number, eye: number, height: number, graduation: number): number {
  const theta = Math.atan2(height - eye, baseline);
  const sec = 1 / Math.cos(theta);
  return baseline * sec * sec * rad(graduation / 2);
}

export const bestBaseline = (eye: number, height: number) => height - eye;

/** Where the error came from when setting the rim with a pre-computed angle. */
export interface SetBudget {
  /** The book's angle is whole minutes, not the exact angle. */
  table: number;
  /** The instrument can only be set to its graduations. */
  instrument: number;
  /** How well you lined the rim up with the sight line. */
  alignment: number;
  total: number;
}

export function setBudget(p: {
  baseline: number;
  eye: number;
  target: number;
  bookAngle: number;
  setting: number;
  rim: number;
}): SetBudget {
  const atBook = heightAt(p.baseline, p.eye, p.bookAngle);
  const atSetting = heightAt(p.baseline, p.eye, p.setting);
  return {
    table: atBook - p.target,
    instrument: atSetting - atBook,
    alignment: p.rim - atSetting,
    total: p.rim - p.target,
  };
}

/** Where the error came from when measuring a rim of unknown height. */
export interface CheckBudget {
  /** You didn't aim exactly at the rim. */
  aim: number;
  /** The instrument rounded your aim to a graduation. */
  instrument: number;
  /** Five-figure table and interpolation. */
  table: number;
  total: number;
}

export function checkBudget(p: {
  baseline: number;
  eye: number;
  rim: number;
  aim: number;
  reading: number;
  /** tan(reading) from the book, as a decimal. */
  bookTan: number;
}): CheckBudget {
  const atAim = heightAt(p.baseline, p.eye, p.aim);
  const atReading = heightAt(p.baseline, p.eye, p.reading);
  const computed = p.eye + p.baseline * p.bookTan;
  return {
    aim: atAim - p.rim,
    instrument: atReading - atAim,
    table: computed - atReading,
    total: computed - p.rim,
  };
}
