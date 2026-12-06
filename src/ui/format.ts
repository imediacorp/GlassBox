/** Feet and inches, the way a tape measure reads, to the nearest eighth of an inch. */

const EIGHTHS = ['', '⅛', '¼', '⅜', '½', '⅝', '¾', '⅞'];

function inchesText(inches: number): string {
  const eighths = Math.round(inches * 8);
  const whole = Math.floor(eighths / 8);
  const frac = EIGHTHS[eighths % 8]!;
  if (whole === 0 && frac) return frac;
  return `${whole}${frac}`;
}

/** 9.9531 -> "9′ 11½″" */
export function feetInches(feet: number): string {
  const sign = feet < 0 ? '−' : '';
  let totalEighths = Math.round(Math.abs(feet) * 96);
  const ft = Math.floor(totalEighths / 96);
  totalEighths -= ft * 96;
  return `${sign}${ft}′ ${inchesText(totalEighths / 8)}″`;
}

/** Signed difference in inches: "+2⅝″", "−⅛″", "0″". */
export function signedInches(feet: number): string {
  const inches = feet * 12;
  if (Math.round(Math.abs(inches) * 8) === 0) return '0″';
  return `${inches < 0 ? '−' : '+'}${inchesText(Math.abs(inches))}″`;
}

/** Unsigned inches: "2⅝″". */
export function inches(feet: number): string {
  return `${inchesText(Math.abs(feet * 12))}″`;
}

/** A plain number with fixed decimals and a proper minus sign. */
export function num(x: number, places: number): string {
  const s = x.toFixed(places);
  return s.startsWith('-') ? `−${s.slice(1)}` : s;
}

const SUPERSCRIPT = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** An integer as a superscript: −6 -> "⁻⁶". */
export const sup = (n: number) =>
  (n < 0 ? '⁻' : '') +
  String(Math.abs(n))
    .split('')
    .map((d) => SUPERSCRIPT[Number(d)])
    .join('');

/** 6.1×10⁻⁶, with a proper minus sign. Plain numbers stay plain. */
export function sci(v: number, digits = 1): string {
  if (Math.abs(v) < 1e-300) return '0';
  const [m, ex] = v.toExponential(digits).split('e');
  const e = Number(ex);
  const mant = m!.replace('-', '−');
  if (e === 0) return mant;
  return `${mant}×10${sup(e)}`;
}
