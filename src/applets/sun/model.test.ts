import { describe, expect, it } from 'vitest';
import {
  STAKE,
  clock,
  crossingTime,
  dateOf,
  daylight,
  declination,
  degMin,
  foundNorth,
  glareCurves,
  len,
  markTip,
  noonShadow,
  offNorth,
  penumbra,
  shadowTip,
  sunAt,
} from './model';

const DEG = 180 / Math.PI;

describe('the sun', () => {
  it('stands over the tropics at the solstices and the equator at the equinoxes', () => {
    expect(declination(172) * DEG).toBeCloseTo(23.44, 0);
    expect(declination(355) * DEG).toBeCloseTo(-23.44, 0);
    expect(Math.abs(declination(80) * DEG)).toBeLessThan(0.6);
    expect(Math.abs(declination(266) * DEG)).toBeLessThan(0.6);
  });

  it('is due south and highest at noon in the north', () => {
    const s = sunAt(40, 172, 12);
    expect(s.azimuth).toBeCloseTo(180, 6);
    expect(s.altitude).toBeCloseTo(90 - 40 + declination(172) * DEG, 6);
    expect(sunAt(40, 172, 11.5).altitude).toBeLessThan(s.altitude);
  });

  it('is due north at noon in the far south', () => {
    expect(sunAt(-35, 172, 12).azimuth).toBeCloseTo(0, 6);
  });

  it('rises in the east and sets in the west', () => {
    const dl = daylight(40, 80)!;
    expect(dl.rise).toBeCloseTo(6, 1);
    expect(dl.set).toBeCloseTo(18, 1);
    expect(Math.abs(sunAt(40, 80, dl.rise + 0.05).azimuth - 90)).toBeLessThan(1.5);
    expect(Math.abs(sunAt(40, 80, dl.set - 0.05).azimuth - 270)).toBeLessThan(1.5);
    expect(daylight(40, 172)!.set - daylight(40, 172)!.rise).toBeGreaterThan(14.5);
  });
});

describe('the shadow', () => {
  it('points away from the sun, and its length is stake / tan(altitude)', () => {
    const s = sunAt(40, 100, 9);
    const tip = shadowTip(40, 100, 9)!;
    expect(len(tip)).toBeCloseTo(STAKE / Math.tan(s.altitude / DEG), 9);
    expect(tip.x * s.e + tip.y * s.n).toBeLessThan(0);
  });

  it('is stake × tan(latitude − declination) at noon', () => {
    const { zenith, length } = noonShadow(40, 172);
    expect(zenith).toBeCloseTo(40 - declination(172) * DEG, 9);
    expect(len(shadowTip(40, 172, 12)!)).toBeCloseTo(length, 9);
  });

  it('comes back to the same length in the afternoon', () => {
    const r = len(shadowTip(40, 120, 9)!);
    const t = crossingTime(40, 120, r)!;
    expect(t).toBeGreaterThan(14.9);
    expect(t).toBeLessThan(15.1);
    expect(len(shadowTip(40, 120, t)!)).toBeCloseTo(r, 9);
  });

  it('blurs by about an inch per ten feet of shadow', () => {
    expect(penumbra(10) * 12).toBeCloseTo(1.12, 1);
    const tip = { x: -6, y: 3 };
    for (let i = 0; i < 50; i++) {
      const m = markTip(tip, Math.random);
      expect(Math.abs(len(m) - len(tip))).toBeLessThanOrEqual(penumbra(len(tip)) / 2 + 1e-12);
      expect(m.x / m.y).toBeCloseTo(tip.x / tip.y, 9);
    }
  });
});

describe('finding north', () => {
  const run = (lat: number, day: number, morning: number) => {
    const m = shadowTip(lat, day, morning)!;
    const t = crossingTime(lat, day, len(m))!;
    return foundNorth(m, shadowTip(lat, day, t)!);
  };

  it('is exact when the sun keeps still (solstice)', () => {
    expect(Math.abs(run(40, 172, 9))).toBeLessThan(0.02);
  });

  it('drifts a few minutes of arc near the equinox, as the sun moves north during the day', () => {
    const err = run(40, 80, 8) * 60;
    expect(Math.abs(err)).toBeGreaterThan(1);
    expect(Math.abs(err)).toBeLessThan(15);
  });

  it('works in the southern hemisphere too', () => {
    expect(Math.abs(run(-34, 355, 9))).toBeLessThan(0.05);
    expect(Math.abs(run(-34, 172, 10))).toBeLessThan(0.05);
  });
});

describe('the court', () => {
  it('suffers least glare running north–south, most running east–west, at mid latitudes', () => {
    const { year } = glareCurves(40, 172);
    const ns = year[0]!;
    const ew = year[45]!; // 90°
    expect(ew).toBeGreaterThan(ns * 2);
    expect(Math.min(...year)).toBe(Math.min(...year.slice(0, 8), ...year.slice(-8)));
  });
});

describe('words', () => {
  it('reads times, dates and angles', () => {
    expect(clock(9.4)).toBe('9:24');
    expect(clock(12)).toBe('12:00');
    expect(dateOf(1)).toBe('1 Jan');
    expect(dateOf(172)).toBe('21 Jun');
    expect(dateOf(365)).toBe('31 Dec');
    expect(degMin(23.44)).toBe('23° 26′');
    expect(offNorth(-0.5)).toBe('0° 30′ west of north');
    expect(offNorth(0.001)).toBe('dead on true north');
  });
});
