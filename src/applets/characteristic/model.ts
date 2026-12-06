/**
 * Characteristic first.
 *
 * A logarithm from the book has two parts. The mantissa (the decimal part) is
 * what the table prints, and it says only which digits the number has. The
 * characteristic (the whole-number part) says how big the number is: where the
 * decimal point goes. The table can't supply it; you have to.
 *
 * Logs here are kept the way the book keeps them: a whole characteristic, which
 * may be negative, plus a positive five-figure mantissa. 0.0347 has the log
 * −2 + 0.54033, written 2̄.54033 ("bar two point five four...").
 */
import { inverseLookup, type InverseTrace } from '../../engine/table';
import { logLookup, tables, type LogLookup } from '../../engine/tables';

export const UNIT = 100000;

/** A logarithm as the book writes it, in whole units of the fifth figure. */
export interface BookLog {
  characteristic: number;
  /** 0 to 99999. */
  mantissa: number;
}

export const fromUnits = (u: number): BookLog => {
  const c = Math.floor(u / UNIT);
  return { characteristic: c, mantissa: u - c * UNIT };
};
export const toUnits = (l: BookLog) => l.characteristic * UNIT + l.mantissa;

/** 2̄.54033 as plain text, with a combining overline on a negative characteristic. */
export function barText(l: BookLog): string {
  const m = String(l.mantissa).padStart(5, '0');
  if (l.characteristic >= 0) return `${l.characteristic}.${m}`;
  return `${String(-l.characteristic)
    .split('')
    .map((d) => d + '̅')
    .join('')}.${m}`;
}

/** The same, as HTML: the bar is a styled overline that survives any font. */
export function barHtml(l: BookLog): string {
  const m = String(l.mantissa).padStart(5, '0');
  if (l.characteristic >= 0) return `${l.characteristic}.${m}`;
  return `<span class="bar">${-l.characteristic}</span>.${m}`;
}

/** The characteristic on its own, as HTML: 2 or bar 2. */
export function charHtml(c: number): string {
  return c >= 0 ? String(c) : `<span class="bar">${-c}</span>`;
}

// ------------------------------------------------------------------ problems

export interface Term {
  /** The number as the problem states it. */
  text: string;
  x: number;
  /** Power it's raised to: 1 multiplies, −1 divides, 20 is a 20th power, 1/2 a square root. */
  power: { num: number; den: number };
}

export interface Problem {
  id: string;
  title: string;
  story: string;
  /** How the problem is written, as HTML. */
  formula: string;
  terms: Term[];
  unit: string;
  /** What a one-figure estimate might look like, for the hint. */
  hint: string;
}

const t = (text: string, num = 1, den = 1): Term => ({ text, x: Number(text.replace(/,/g, '')), power: { num, den } });

export const PROBLEMS: readonly Problem[] = [
  {
    id: 'paint',
    title: 'Paint for the court',
    story:
      'A full court is 94 ft by 50 ft. A gallon of court paint covers about 350 square feet, which is 0.00285 gallons for every square foot. How many gallons for one coat?',
    formula: '94 × 50 × 0.00285',
    terms: [t('94'), t('50'), t('0.00285')],
    unit: 'gallons',
    hint: '100 × 50 is 5000, and 0.003 of that is…',
  },
  {
    id: 'light',
    title: 'Sunlight’s journey',
    story:
      'The sun is about 92,960,000 miles away and light travels 186,282 miles every second. How many seconds old is the sunlight landing on the court?',
    formula: '92,960,000 ÷ 186,282',
    terms: [t('92,960,000'), t('186,282', -1)],
    unit: 'seconds',
    hint: '90 million over 200 thousand…',
  },
  {
    id: 'fall',
    title: 'A ball off the rim',
    story:
      'A ball rolls off the rim and drops 10 feet. Gravity is 32.17 ft/s², and the time to fall h feet is √(2h ÷ g). How many seconds before it hits the floor?',
    formula: '√(20 ÷ 32.17)',
    terms: [t('20', 1, 2), t('32.17', -1, 2)],
    unit: 'seconds',
    hint: '20 over 32 is about two-thirds; the square root of a number under 1 is bigger than the number…',
  },
  {
    id: 'growth',
    title: 'Twenty weeks of growth',
    story:
      'A channel gains 3.5% more subscribers every week. After 20 weeks, how many times bigger is it? That’s 1.035 multiplied by itself twenty times.',
    formula: '1.035<sup>20</sup>',
    terms: [t('1.035', 20)],
    unit: 'times',
    hint: '3.5% for 20 weeks is 70% simple interest; compounding adds a bit more…',
  },
  {
    id: 'fold',
    title: 'Fold a sheet of paper',
    story:
      'A sheet of paper is 0.0039 inches thick, and every fold doubles it. Fold it 42 times (you can’t, but pretend). There are 63,360 inches in a mile. How many miles thick?',
    formula: '2<sup>42</sup> × 0.0039 ÷ 63,360',
    terms: [t('2', 42), t('0.0039'), t('63,360', -1)],
    unit: 'miles',
    hint: '2¹⁰ is about 1000, so 2⁴² is about 4 × 1000⁴…',
  },
  {
    id: 'ball',
    title: 'Size of the ball',
    story:
      'A men’s basketball holds about 0.2618 cubic feet of air. A sphere’s diameter is the cube root of 6V ÷ π. How many feet across is it?',
    formula: '∛(6 × 0.2618 ÷ 3.1416)',
    terms: [t('6', 1, 3), t('0.2618', 1, 3), t('3.1416', -1, 3)],
    unit: 'feet',
    hint: '6 × 0.26 ÷ 3 is about half, and the cube root of a half is a bit less than 1…',
  },
];

// ------------------------------------------------------------------ the working

export interface TermWork {
  term: Term;
  look: LogLookup;
  log: BookLog;
  /** For a fractional power: the characteristic made a multiple of the root before dividing. */
  adjust: { characteristic: number; whole: number; mantissa: number } | null;
  /** log × power, as the book carries it. */
  scaled: BookLog;
}

export interface Solution {
  terms: TermWork[];
  /** Sum of the scaled mantissas, in units (may exceed one), and what carries. */
  mantissaSum: number;
  carry: number;
  characteristicSum: number;
  total: BookLog;
  antilog: InverseTrace;
  /** Five significant figures, 10000–99999. */
  figures: number;
  answer: number;
  exact: number;
  /** answer / exact − 1. */
  relError: number;
}

/** The characteristic of x: how many places the decimal point sits from just after the first digit. */
export function characteristicOf(x: number): number {
  return logLookup(x).characteristic;
}

/**
 * Multiply a book log by a power. Whole powers multiply directly. A root
 * divides, and the book's rule is to first move the characteristic down to a
 * multiple of the root, carrying the difference into the mantissa, so the
 * mantissa stays positive: 1̄.79358 ÷ 2 = (2̄ + 1.79358) ÷ 2 = 1̄.89679.
 */
export function scaleLog(log: BookLog, num: number, den: number): { scaled: BookLog; adjust: TermWork['adjust'] } {
  // Negative powers come out right too: the units go negative and fromUnits keeps the mantissa positive.
  let u = toUnits(log) * num;
  if (den === 1) return { scaled: fromUnits(u), adjust: null };
  const l = fromUnits(u);
  const k = ((l.characteristic % den) + den) % den;
  const adjust = k === 0 ? null : { characteristic: l.characteristic - k, whole: k, mantissa: l.mantissa };
  u = Math.round(u / den);
  return { scaled: fromUnits(u), adjust };
}

export function solve(p: Problem): Solution {
  const terms: TermWork[] = p.terms.map((term) => {
    const look = logLookup(term.x);
    const log: BookLog = { characteristic: look.characteristic, mantissa: look.trace.result };
    // A mantissa of 1.00000 can come out of a row that ends at the next decade.
    const fixed = fromUnits(toUnits(log));
    const { scaled, adjust } = scaleLog(fixed, term.power.num, term.power.den);
    return { term, look, log: fixed, adjust, scaled };
  });
  const mantissaSum = terms.reduce((s, w) => s + w.scaled.mantissa, 0);
  const carry = Math.floor(mantissaSum / UNIT);
  const characteristicSum = terms.reduce((s, w) => s + w.scaled.characteristic, 0);
  const total: BookLog = { characteristic: characteristicSum + carry, mantissa: mantissaSum - carry * UNIT };
  const lastCell = tables.log.cell(tables.log.rowCount * tables.log.spec.columns - 1);
  const antilog = inverseLookup(tables.log, Math.min(total.mantissa, lastCell))!;
  const figures = 10000 + antilog.n;
  const answer = (figures / 10000) * 10 ** total.characteristic;
  const exact = p.terms.reduce((v, w) => v * w.x ** (w.power.num / w.power.den), 1);
  return {
    terms,
    mantissaSum,
    carry,
    characteristicSum,
    total,
    antilog,
    figures,
    answer,
    exact,
    relError: answer / exact - 1,
  };
}

/**
 * Five significant figures with the decimal point placed by a characteristic:
 * (19898, 0) -> "1.9898", (19898, −2) -> "0.019898", (17150, 5) -> "171,500".
 */
export function placePoint(figures: number, c: number): string {
  const digits = String(figures);
  let s: string;
  if (c < 0) s = `0.${'0'.repeat(-c - 1)}${digits}`;
  else if (c >= 4) s = digits + '0'.repeat(c - 4);
  else s = `${digits.slice(0, c + 1)}.${digits.slice(c + 1)}`;
  if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, '');
  const [whole, frac] = s.split('.');
  const grouped = whole!.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return frac ? `${grouped}.${frac}` : grouped;
}

/** How far an estimate is from the answer, as a factor: 1.3 means 30% high, 1/1.3 30% low. */
export function estimateFactor(estimate: number, answer: number): number {
  return estimate / answer;
}

/** Plain-language verdict on an estimate. */
export function judgeEstimate(estimate: number, answer: number): { ok: boolean; text: string } {
  const f = estimateFactor(estimate, answer);
  const big = Math.max(f, 1 / f);
  if (big < 1.5) return { ok: true, text: 'Right size, and close. That is number sense.' };
  if (big < 3.2) return { ok: true, text: `Right size: within a factor of ${big.toFixed(1)}.` };
  const places = Math.round(Math.log10(big));
  if (places >= 1)
    return {
      ok: false,
      text: `${f > 1 ? 'Too big' : 'Too small'} by about ${places === 1 ? 'ten times' : `${places} powers of ten`}: the decimal point would have been in the wrong place.`,
    };
  return { ok: false, text: `Off by a factor of ${big.toFixed(1)}, ${f > 1 ? 'high' : 'low'}.` };
}

/** "×", "÷", "×…²⁰", "√" labels for a term. */
export function opLabel(term: Term): string {
  const { num, den } = term.power;
  const sup = (n: number) =>
    String(n)
      .split('')
      .map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])
      .join('');
  const mag = Math.abs(num);
  let s = term.text;
  if (mag !== 1) s += sup(mag);
  if (den === 2) s = `√${s}`;
  if (den === 3) s = `∛${s}`;
  return `${num < 0 ? '÷' : '×'} ${s}`;
}
