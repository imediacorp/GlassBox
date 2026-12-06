/**
 * The Virtual Clinometer.
 *
 * Task 1, set the rim: work out the sighting angle from rise ÷ run with an inverse
 * look-up in the tangent table, set the instrument, raise the backboard onto the
 * sight line, then check with a tape.
 *
 * Task 2, measure a rim: aim at a rim of unknown height, read the instrument,
 * look up the tangent, multiply by the baseline, then check with a tape.
 *
 * In both, the learner estimates before the book opens, and the error is broken
 * down by where it came from.
 */
import '../../styles/workbook.css';
import '../../styles/chart.css';
import './clinometer.css';
import { inverseLookup, lookup } from '../../engine/table';
import { formatAngle, formatAngleFine, formatDecimal, tables } from '../../engine/tables';
import { feetInches, inches, num, signedInches } from '../../ui/format';
import { TableView, type TableHighlight } from '../../ui/tableView';
import { ErrorChart } from './errorChart';
import {
  INSTRUMENTS,
  REGULATION_RIM,
  angleTo,
  bestBaseline,
  checkBudget,
  heightAt,
  heightUncertainty,
  readInstrument,
  setBudget,
} from './model';
import { Scene } from './scene';

const tan = tables.tan;
const FIVE = 1e5;
const S = tan.spec.subdivisions;
const MIN_BASELINE = 5;
const MAX_BASELINE = 40;

const $ = <T extends Element = HTMLElement>(sel: string) => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};

// ------------------------------------------------------------------ state

type Mode = 'set' | 'check';
const STEPS = {
  set: ['estimate', 'find-row', 'find-cell', 'find-parts', 'align', 'reveal'],
  check: ['aim', 'estimate', 'read-cell', 'read-parts', 'multiply', 'reveal'],
} as const;
type Step = (typeof STEPS)[Mode][number];

const state = {
  mode: 'set' as Mode,
  step: 0,
  baseline: 20,
  eye: 0,
  instrument: INSTRUMENTS[0]!,
  tries: 0,
  feedback: null as { text: string; ok: boolean } | null,
  estimate: null as number | null,
  tape: null as number | null,
  // Task 1: the rim you are raising.
  rim: randomBetween(8.2, 9.2),
  // Task 2: the rim someone else bolted up.
  hiddenRim: hiddenRimHeight(),
  aim: 20 * 60,
  reading: null as number | null,
};

function randomBetween(a: number, b: number) {
  return a + Math.random() * (b - a);
}

function hiddenRimHeight() {
  let h: number;
  do h = randomBetween(9.25, 10.75);
  while (Math.abs(h - REGULATION_RIM) < 0.1);
  return h;
}

const step = (): Step => STEPS[state.mode][state.step]!;
const at = (s: Step) => STEPS[state.mode].indexOf(s as never);
const reached = (s: Step) => state.step >= at(s);
const grad = () => state.instrument.graduation;

// ------------------------------------------------------------------ derived

function setPlan() {
  const target = Math.round(((REGULATION_RIM - state.eye) / state.baseline) * FIVE);
  const inv = inverseLookup(tan, target)!;
  const cellIndex = inv.cellN / S;
  const step = tan.cell(cellIndex + 1) - inv.tabulated;
  const exact = angleTo(state.baseline, state.eye, REGULATION_RIM);
  return { target, inv, cellIndex, step, exact, setting: readInstrument(inv.n, grad()) };
}

function checkPlan() {
  if (state.reading === null) return null;
  const fwd = lookup(tan, state.reading);
  const step = tan.cell(fwd.cellN / S + 1) - fwd.tabulated;
  const bookTan = fwd.result / FIVE;
  return { fwd, step, bookTan, computed: state.eye + state.baseline * bookTan };
}

/** Where the sight line is pointing right now, or null if the instrument isn't set. */
function sightAngle(): number | null {
  if (state.mode === 'check') return state.reading ?? state.aim;
  return reached('align') ? setPlan().setting : null;
}

const sceneRim = () => (state.mode === 'set' ? state.rim : state.hiddenRim);

// ------------------------------------------------------------------ views

const WIDE_VIEW = { xMin: -4, xMax: MAX_BASELINE + 2, yMin: -2.7, yMax: 15 };
const narrowScreen = matchMedia('(max-width: 640px)');
const scene = new Scene($<SVGSVGElement>('#scene'), WIDE_VIEW, 920, 'full');
/** While the observer is being dragged the view holds still, so the ground doesn't slide under the finger. */
let heldView: typeof WIDE_VIEW | null = null;

/**
 * On a phone the full 40 ft baseline makes everything tiny, so show only the ground
 * in use: out past the observer to the next 5 ft mark, and never less than 15 ft.
 */
function sceneView() {
  if (heldView) return heldView;
  if (!narrowScreen.matches) return WIDE_VIEW;
  const xMax = Math.min(WIDE_VIEW.xMax, Math.max(15, Math.ceil((state.baseline + 2) / 5) * 5));
  return { ...WIDE_VIEW, xMax };
}
const EYE_SPAN = 2.4;
const EYE_PX = 168;
const eyepiece = new Scene(
  $<SVGSVGElement>('#eyepiece'),
  { xMin: -EYE_SPAN / 2, xMax: EYE_SPAN / 2, yMin: 0, yMax: EYE_SPAN },
  EYE_PX,
  'eyepiece',
);
const tableHost = $('#table-host');
const tableView = new TableView(tableHost, tan);
const chart = new ErrorChart($('#chart'), $('#chart-table'), (b) => setBaseline(b));

const ui = {
  baseline: $<HTMLInputElement>('#baseline'),
  baselineOut: $<HTMLOutputElement>('#baseline-out'),
  eye: $<HTMLSelectElement>('#eye'),
  instrument: $<HTMLSelectElement>('#instrument'),
  dial: $<HTMLOutputElement>('#dial'),
  dialSub: $('#dial-sub'),
  eyepieceLabel: $('#eyepiece-label'),
  working: $('#working'),
  action: $('#action'),
  errorLede: $('#error-lede'),
  tabSet: $<HTMLButtonElement>('#tab-set'),
  tabCheck: $<HTMLButtonElement>('#tab-check'),
};

ui.instrument.innerHTML = INSTRUMENTS.map((i) => `<option value="${i.id}">${i.name}</option>`).join('');

// ------------------------------------------------------------------ rendering

function renderScene() {
  const sight = sightAngle();
  const rim = sceneRim();
  scene.setView(sceneView(), scene.svg.getBoundingClientRect().width || 920);
  scene.render({ baseline: state.baseline, eye: state.eye, rim, sight, tape: state.tape });

  // The eyepiece looks along the sight line, at the plumb line.
  const svg = eyepiece.svg;
  const centre = sight === null ? rim : heightAt(state.baseline, state.eye, sight);
  eyepiece.setView({ xMin: -EYE_SPAN / 2, xMax: EYE_SPAN / 2, yMin: centre - EYE_SPAN / 2, yMax: centre + EYE_SPAN / 2 });
  eyepiece.render({ baseline: state.baseline, eye: state.eye, rim, sight, tape: null });
  const c = EYE_PX / 2;
  if (sight !== null) {
    svg.insertAdjacentHTML(
      'beforeend',
      `<g stroke="var(--lens)" stroke-width="1" opacity="0.9">
        <line x1="0" y1="${c}" x2="${c - 10}" y2="${c}"/><line x1="${c + 10}" y1="${c}" x2="${EYE_PX}" y2="${c}"/>
        <line x1="${c}" y1="0" x2="${c}" y2="${c - 10}"/><line x1="${c}" y1="${c + 10}" x2="${c}" y2="${EYE_PX}"/>
        <circle cx="${c}" cy="${c}" r="3" fill="none"/></g>`,
    );
  }
  const live = canDragEyepiece();
  svg.classList.toggle('idle', sight === null);
  svg.style.cursor = live ? 'ns-resize' : 'default';
  ui.eyepieceLabel.textContent = sight === null ? 'Instrument not set' : 'Eyepiece';

  // The dial shows only what the instrument can show: the angle to its graduation.
  if (sight === null) {
    ui.dial.textContent = '—';
    ui.dialSub.textContent = 'set it after the look-up';
  } else if (state.mode === 'check' && state.reading === null) {
    ui.dial.textContent = formatAngle(readInstrument(state.aim, grad()));
    ui.dialSub.textContent = `live · ${state.instrument.reads}`;
  } else {
    ui.dial.textContent = formatAngle(sight);
    ui.dialSub.textContent = state.mode === 'set' ? 'set and locked' : 'reading taken';
  }
}

function renderTable() {
  const s = step();
  const closed = s === 'estimate' || s === 'aim';
  tableHost.classList.toggle('closed', closed);
  // Closed means closed for everyone: no reading the blurred page with a screen reader either.
  tableHost.inert = closed;
  if (state.mode === 'set') {
    const p = setPlan();
    if (!reached('find-row')) return tableView.show(p.inv.row);
    let hl: TableHighlight = { row: p.inv.row };
    if (reached('find-cell')) hl = { row: p.inv.row, column: p.inv.column, cell: true };
    if (reached('find-parts')) {
      if (p.inv.k === S) {
        const next = p.cellIndex + 1;
        hl = { row: Math.floor(next / 10), column: next % 10, cell: true };
      } else if (p.inv.k > 0) {
        hl.k = p.inv.k;
      }
    }
    return tableView.show(hl.row!, hl);
  }
  const plan = checkPlan();
  if (!plan || !reached('read-cell')) return tableView.show(Math.floor(state.aim / 60));
  const hl: TableHighlight = { row: plan.fwd.row, column: plan.fwd.column, cell: true };
  if (reached('read-parts') && plan.fwd.k > 0) hl.k = plan.fwd.k;
  tableView.show(plan.fwd.row, hl);
}

function renderWorking() {
  const items: string[] = [];
  const B = trim(state.baseline);
  const e = state.eye;

  if (state.mode === 'set') {
    const p = setPlan();
    const rise = e ? `(10 − ${e})` : '10';
    const exactRatio = ((REGULATION_RIM - e) / state.baseline) * FIVE;
    items.push(
      `<span class="eq">rise ÷ run = ${rise} ÷ ${B} = <mark>${formatDecimal(p.target)}</mark></span>` +
        `<span class="aside">That ratio is the tangent of the sighting angle${Number.isInteger(Math.round(exactRatio * 1e6) / 1e6) ? '' : ', to five figures'}.</span>`,
    );
    if (reached('find-row')) {
      items.push(`Estimate first: about <mark>${state.estimate}°</mark>.`);
      items.push(`${formatDecimal(p.target)} lies in the <mark>${p.inv.row}°</mark> row.`);
    }
    if (reached('find-cell')) {
      items.push(
        `Largest entry not over it: <span class="eq">tan ${formatAngle(p.inv.cellN)} = ${formatDecimal(p.inv.tabulated)}</span>.` +
          `<span class="aside">Left over: ${pad5(p.target)} − ${pad5(p.inv.tabulated)} = <b>${p.inv.remainder}</b>, in units of the fifth figure.</span>`,
      );
    }
    if (reached('find-parts')) {
      let text: string;
      if (p.inv.k === 0) text = `Nothing left over worth a minute: the angle is <mark>${formatAngle(p.inv.n)}</mark>.`;
      else if (p.inv.k === S)
        text = `${p.inv.remainder} is nearer the whole step (${p.step}) than any part of it, so take the next entry: <mark>${formatAngle(p.inv.n)}</mark>.`;
      else
        text = `The step to the next entry is ${p.step}. Its part for <b>${p.inv.k}′</b> is ${p.inv.meanDiff}, the nearest to ${p.inv.remainder}. The angle is <mark>${formatAngle(p.inv.n)}</mark>.`;
      items.push(
        text +
          `<span class="aside">The exact angle is ${formatAngleFine(p.exact)}; the book gets you to the nearest minute.</span>`,
      );
    }
    if (reached('align')) {
      const diff = p.setting - p.inv.n;
      const inst = state.instrument;
      items.push(
        `The ${inst.name.toLowerCase()} reads ${inst.reads}: set it to <mark>${formatAngle(p.setting)}</mark>.` +
          (diff
            ? `<span class="aside">That's ${Math.abs(diff)}′ ${diff > 0 ? 'steeper' : 'shallower'} than the book's angle. Watch what it costs.</span>`
            : ''),
      );
    }
    if (reached('reveal')) items.push(`Tape up the plumb line: the rim is at <mark>${feetInches(state.rim)}</mark>.`);
  } else {
    items.push(
      `Baseline: ${B} ft, taped along the ground from the plumb line${e ? `; eye ${e} ft above the ground` : ''}.`,
    );
    const plan = checkPlan();
    if (plan && reached('estimate')) {
      items.push(
        `Reading: <mark>${formatAngle(state.reading!)}</mark>.<span class="aside">${state.instrument.name}, read ${state.instrument.reads}.</span>`,
      );
    }
    if (plan && reached('read-cell')) {
      const f = plan.fwd;
      items.push(`Estimate first: about <mark>${trim(state.estimate!)} ft</mark>.`);
      items.push(
        `tan ${formatAngle(f.cellN)}: row ${f.row}°, column ${tan.spec.columnLabel(f.column)} → <span class="eq">${formatDecimal(f.tabulated)}</span>` +
          (f.k === 0 ? `. No minutes left over: <mark>${formatDecimal(f.result)}</mark>.` : '.'),
      );
    }
    if (plan && reached('read-parts') && plan.fwd.k > 0) {
      const f = plan.fwd;
      items.push(
        `Add the part for ${f.k}′ of the step (${plan.step}): <span class="eq">+ ${f.meanDiff} → <mark>${formatDecimal(f.result)}</mark></span>.`,
      );
    }
    if (plan && reached('multiply')) {
      items.push(
        `<span class="eq">height = ${e ? `${e} + ` : ''}${B} × ${formatDecimal(plan.fwd.result)} = <mark>${num(plan.computed, 4)} ft</mark></span> ≈ ${feetInches(plan.computed)}.` +
          `<span class="aside">You estimated about ${trim(state.estimate!)} ft.</span>`,
      );
    }
    if (reached('reveal')) items.push(`Tape up the plumb line: the rim is at <mark>${feetInches(state.hiddenRim)}</mark>.`);
  }
  ui.working.innerHTML = items.map((i) => `<li>${i}</li>`).join('');
}

function renderAction() {
  const s = step();
  const fb = state.feedback
    ? `<p class="feedback${state.feedback.ok ? ' ok' : ''}" role="status">${state.feedback.text}</p>`
    : '';
  const next = (label: string) => `<div class="row"><button class="btn" data-act="next">${label}</button></div>`;
  let html = '';

  if (state.mode === 'set') {
    switch (s) {
      case 'estimate':
        html = `<p class="prompt">Before you open the book: roughly what angle will you need?</p>
          <form class="row" data-form="estimate"><input type="number" name="v" min="0" max="90" step="any" placeholder="degrees" aria-label="Estimated angle in degrees" required/>
          <button class="btn">Check</button>${state.tries >= 2 ? '<button type="button" class="btn quiet" data-act="explain">Show me how</button>' : ''}</form>${fb}`;
        break;
      case 'find-row':
        html = next('Find the entry →');
        break;
      case 'find-cell':
        html = next('Use the proportional parts →');
        break;
      case 'find-parts':
        html = next('Set the instrument →');
        break;
      case 'align':
        html = `<p class="prompt">Raise or lower the backboard until the front of the rim sits on the cross-hairs.</p>
          <p>Drag the backboard in the scene, drag in the eyepiece for fine work, or nudge it:</p>
          <div class="row">
            <button class="btn quiet" data-nudge="1">▲ 1″</button><button class="btn quiet" data-nudge="0.125">▲ ⅛″</button>
            <button class="btn quiet" data-nudge="-0.125">▼ ⅛″</button><button class="btn quiet" data-nudge="-1">▼ 1″</button>
          </div>
          <div class="row"><button class="btn" data-act="next">Bolt it down</button></div>`;
        break;
      case 'reveal': {
        const p = setPlan();
        const b = setBudget({
          baseline: state.baseline,
          eye: state.eye,
          target: REGULATION_RIM,
          bookAngle: p.inv.n,
          setting: p.setting,
          rim: state.rim,
        });
        html = `<p class="verdict">${verdict(b.total, 'set')}</p>
          ${budgetTable([
            ['Book angle, to the nearest minute', b.table],
            ['Instrument set to its graduation', b.instrument],
            ['Your alignment by eye', b.alignment],
            ['Rim height minus 10 ft', b.total, true],
          ])}
          ${lesson([b.table, b.instrument, b.alignment], ['the table', 'the instrument', 'your alignment'])}
          <div class="row"><button class="btn" data-act="again">Lower it and try again</button><button class="btn quiet" data-act="to-check">Now measure a rim →</button></div>`;
        break;
      }
    }
  } else {
    switch (s) {
      case 'aim':
        html = `<p class="prompt">Someone has already bolted this rim up. Nobody knows exactly how high it is.</p>
          <p>Aim the sight line at the front edge of the rim: drag in the scene, then fine-tune in the eyepiece (arrow keys work too).</p>
          <div class="row"><button class="btn" data-act="read">Take the reading</button></div>`;
        break;
      case 'estimate':
        html = `<p class="prompt">Before the table: roughly how high is the rim?</p>
          <form class="row" data-form="estimate"><input type="number" name="v" min="0" max="40" step="any" placeholder="feet" aria-label="Estimated height in feet" required/>
          <button class="btn">Check</button>${state.tries >= 2 ? '<button type="button" class="btn quiet" data-act="explain">Show me how</button>' : ''}</form>${fb}`;
        break;
      case 'read-cell':
        html = next(checkPlan()!.fwd.k > 0 ? 'Add the proportional part →' : 'Multiply it out →');
        break;
      case 'read-parts':
        html = next('Multiply it out →');
        break;
      case 'multiply':
        html = next('Run the tape up the plumb line →');
        break;
      case 'reveal': {
        const plan = checkPlan()!;
        const b = checkBudget({
          baseline: state.baseline,
          eye: state.eye,
          rim: state.hiddenRim,
          aim: state.aim,
          reading: state.reading!,
          bookTan: plan.bookTan,
        });
        html = `<p class="verdict">${verdict(b.total, 'check')}</p>
          ${budgetTable([
            ['Your aim', b.aim],
            ['Instrument rounding to its graduation', b.instrument],
            ['Five-figure table', b.table],
            ['Your figure minus the tape', b.total, true],
          ])}
          ${lesson([b.aim, b.instrument, b.table], ['your aim', 'the instrument', 'the table'])}
          <div class="row"><button class="btn" data-act="new-rim">Measure another rim</button><button class="btn quiet" data-act="to-set">Set a rim at 10 ft →</button></div>`;
        break;
      }
    }
  }
  ui.action.innerHTML = html;
}

function renderChart() {
  const height = REGULATION_RIM;
  chart.update({
    baseline: state.baseline,
    eye: state.eye,
    height,
    graduation: grad(),
    minBaseline: MIN_BASELINE,
    maxBaseline: MAX_BASELINE,
  });
  const u = heightUncertainty(state.baseline, state.eye, height, grad());
  const best = bestBaseline(state.eye, height);
  const ub = heightUncertainty(best, state.eye, height, grad());
  const halfGrad = grad() / 2;
  const half = halfGrad >= 1 ? `${halfGrad}′` : '½′';
  ui.errorLede.innerHTML =
    `With a ${state.instrument.name.toLowerCase()}, reading ${state.instrument.reads}, you can be out by half a graduation (±${half}). ` +
    `From ${trim(state.baseline)} ft that moves a 10 ft rim by <b>±${inches(u)}</b>. ` +
    (Math.abs(best - state.baseline) < 0.25
      ? `You're standing in the best spot: the sight line is at 45°.`
      : `Stand ${trim(best)} ft away, where the sight line is at 45°, and it drops to ±${inches(ub)}.`);
}

function renderPanel() {
  renderTable();
  renderWorking();
  renderAction();
}

function renderAll() {
  ui.baseline.value = String(state.baseline);
  ui.baselineOut.textContent = `${trim(state.baseline)} ft`;
  ui.eye.value = String(state.eye);
  ui.instrument.value = state.instrument.id;
  ui.tabSet.setAttribute('aria-selected', String(state.mode === 'set'));
  ui.tabCheck.setAttribute('aria-selected', String(state.mode === 'check'));
  renderScene();
  renderPanel();
  renderChart();
}

// ------------------------------------------------------------------ text helpers

function trim(x: number) {
  return Number.isInteger(x) ? String(x) : String(Math.round(x * 100) / 100);
}

function pad5(units: number) {
  return String(units % FIVE).padStart(5, '0');
}

function verdict(total: number, mode: Mode): string {
  const off = Math.abs(total * 12);
  const dir = mode === 'set' ? (total > 0 ? 'high' : 'low') : total > 0 ? 'over' : 'under';
  if (off < 1 / 16) return mode === 'set' ? 'Dead on. Bolt it down.' : 'Spot on: your figure matches the tape.';
  if (off <= 0.25) return `Within a quarter inch (${inches(total)} ${dir}). Bolt it down.`;
  if (off <= 1) return `Within an inch: ${inches(total)} ${dir}.`;
  return mode === 'set' ? `The rim is ${inches(total)} ${dir}.` : `Your figure is ${inches(total)} ${dir}.`;
}

function budgetTable(rows: [string, number, boolean?][]): string {
  return `<table class="budget"><tbody>${rows
    .map(([label, v, total]) => `<tr${total ? ' class="total"' : ''}><td>${label}</td><td>${signedInches(v)}</td></tr>`)
    .join('')}</tbody></table>`;
}

function lesson(values: number[], names: string[]): string {
  let i = 0;
  values.forEach((v, j) => {
    if (Math.abs(v) > Math.abs(values[i]!)) i = j;
  });
  const biggest = names[i]!;
  if (biggest === 'the instrument' && grad() > 1) {
    return `<p>The biggest share came from ${biggest}. Try a finer instrument, or stand where a misread angle costs least (see the chart).</p>`;
  }
  if (biggest === 'the table') {
    return `<p>The five-figure table was the biggest share, and even that is a tiny fraction of an inch.</p>`;
  }
  return `<p>The biggest share came from ${biggest}. The five-figure table contributed ${inches(values[names.indexOf('the table')]!)}: the book is never the weak link.</p>`;
}

// ------------------------------------------------------------------ transitions

function advance() {
  state.feedback = null;
  state.tries = 0;
  state.step = Math.min(state.step + 1, STEPS[state.mode].length - 1);
  if (state.mode === 'check' && step() === 'read-parts' && checkPlan()!.fwd.k === 0) state.step++;
  if (step() === 'reveal') {
    renderPanel();
    renderScene();
    animateTape(sceneRim());
    return;
  }
  renderPanel();
  renderScene();
}

/** Restart the current task (geometry changed, or a new attempt). */
function restart() {
  state.step = 0;
  state.tries = 0;
  state.feedback = null;
  state.estimate = null;
  state.tape = null;
  state.reading = null;
}

function setMode(mode: Mode) {
  if (mode === state.mode) return;
  state.mode = mode;
  restart();
  if (mode === 'check') state.hiddenRim = hiddenRimHeight();
  else state.rim = randomBetween(8.2, 9.2);
  renderAll();
}

function setBaseline(b: number) {
  const nb = Math.min(MAX_BASELINE, Math.max(MIN_BASELINE, Math.round(b * 2) / 2));
  if (nb === state.baseline) return;
  state.baseline = nb;
  restart();
  renderAll();
}

function checkEstimate(value: number) {
  if (state.mode === 'set') {
    const p = setPlan();
    const exactDeg = p.exact / 60;
    const ratio = p.target / FIVE;
    if (Math.abs(value - exactDeg) <= 5) {
      state.estimate = Math.round(value * 10) / 10;
      advance();
      return;
    }
    state.tries++;
    if (value > 45 && ratio < 1)
      state.feedback = {
        ok: false,
        text: `Too steep. At 45° the rise equals the run (tan 45° = 1). Your ratio, ${formatDecimal(p.target)}, is less than 1, so the angle is under 45°.`,
      };
    else if (value < 45 && ratio > 1)
      state.feedback = { ok: false, text: `Too shallow. The rise is more than the run, so the angle is over 45° (tan 45° = 1).` };
    else
      state.feedback = {
        ok: false,
        text: `Not quite. Landmarks: tan 20° ≈ 0.36, tan 30° ≈ 0.58, tan 45° = 1, tan 60° ≈ 1.73. Where does ${formatDecimal(p.target)} fall?`,
      };
  } else {
    const expect = heightAt(state.baseline, state.eye, state.reading!);
    if (Math.abs(value - expect) <= Math.max(1, expect * 0.12)) {
      state.estimate = value;
      advance();
      return;
    }
    state.tries++;
    const deg = state.reading! / 60;
    state.feedback = {
      ok: false,
      text:
        `Not quite. At 45° the rim would be as high above the instrument as you are far away (${trim(state.baseline)} ft). ` +
        `Your angle, ${formatAngle(state.reading!)}, is ${deg < 45 ? 'shallower' : 'steeper'}. Landmarks: tan 20° ≈ 0.36, tan 30° ≈ 0.58, tan 60° ≈ 1.73` +
        (state.eye ? `; and add your eye height, ${state.eye} ft.` : '.'),
    };
  }
  renderAction();
  ui.action.querySelector<HTMLInputElement>('input')?.focus();
}

function explainEstimate() {
  if (state.mode === 'set') {
    const p = setPlan();
    state.estimate = Math.round(p.exact / 60);
  } else {
    state.estimate = Math.round(heightAt(state.baseline, state.eye, state.reading!) * 2) / 2;
  }
  advance();
}

let tapeFrame = 0;
function animateTape(to: number) {
  cancelAnimationFrame(tapeFrame);
  const start = performance.now();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick = (t: number) => {
    const f = reduce ? 1 : Math.min(1, (t - start) / 900);
    state.tape = to * (1 - (1 - f) ** 3);
    renderScene();
    if (f < 1) tapeFrame = requestAnimationFrame(tick);
  };
  tapeFrame = requestAnimationFrame(tick);
}

// ------------------------------------------------------------------ input

ui.tabSet.addEventListener('click', () => setMode('set'));
ui.tabCheck.addEventListener('click', () => setMode('check'));
for (const tab of [ui.tabSet, ui.tabCheck]) {
  tab.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
      const other = tab === ui.tabSet ? ui.tabCheck : ui.tabSet;
      other.focus();
      other.click();
    }
  });
}

ui.baseline.addEventListener('input', () => setBaseline(Number(ui.baseline.value)));
ui.eye.addEventListener('change', () => {
  state.eye = Number(ui.eye.value);
  restart();
  renderAll();
});
ui.instrument.addEventListener('change', () => {
  state.instrument = INSTRUMENTS.find((i) => i.id === ui.instrument.value)!;
  if (state.mode === 'set') {
    if (reached('align')) {
      state.step = at('align');
      state.tape = null;
    }
  } else if (state.step > 0) {
    restart();
  }
  renderAll();
});

ui.action.addEventListener('click', (ev) => {
  const btn = (ev.target as Element).closest<HTMLButtonElement>('button');
  if (!btn) return;
  const nudge = btn.dataset.nudge;
  if (nudge) {
    moveRim(Number(nudge) / 12);
    return;
  }
  switch (btn.dataset.act) {
    case 'next':
      advance();
      break;
    case 'explain':
      explainEstimate();
      break;
    case 'read':
      state.reading = readInstrument(state.aim, grad());
      advance();
      break;
    case 'again':
      state.rim = randomBetween(8.2, 9.2);
      state.tape = null;
      state.step = at('align');
      renderPanel();
      renderScene();
      break;
    case 'new-rim':
      state.hiddenRim = hiddenRimHeight();
      restart();
      renderAll();
      break;
    case 'to-check':
      setMode('check');
      break;
    case 'to-set':
      setMode('set');
      break;
  }
});

ui.action.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const input = (ev.target as HTMLFormElement).elements.namedItem('v') as HTMLInputElement;
  const v = Number(input.value);
  if (input.value.trim() === '' || !Number.isFinite(v)) return;
  checkEstimate(v);
});

function moveRim(byFeet: number) {
  if (state.mode !== 'set' || step() !== 'align') return;
  state.rim = Math.min(14, Math.max(6, state.rim + byFeet));
  renderScene();
}

const canAim = () => state.mode === 'check' && step() === 'aim';
const canAlign = () => state.mode === 'set' && step() === 'align';
const canDragEyepiece = () => canAim() || canAlign();

function aimAt(x: number, y: number) {
  if (x > state.baseline - 0.5) return;
  state.aim = Math.min(85 * 60, Math.max(0, angleTo(state.baseline - x, state.eye, y)));
  renderScene();
}

// Scene: drag the observer along the ground, aim, or raise the backboard.
let sceneDrag: 'observer' | 'aim' | 'rim' | null = null;
scene.svg.addEventListener('pointerdown', (ev) => {
  const handle = (ev.target as Element).closest('[data-handle="observer"]');
  if (handle) {
    sceneDrag = 'observer';
    heldView = sceneView();
  }
  else if (canAim()) sceneDrag = 'aim';
  else if (canAlign()) sceneDrag = 'rim';
  else return;
  scene.svg.setPointerCapture(ev.pointerId);
  sceneMove(ev);
});
scene.svg.addEventListener('pointermove', (ev) => {
  if (sceneDrag) sceneMove(ev);
});
const endSceneDrag = () => {
  const wasObserver = sceneDrag === 'observer';
  sceneDrag = null;
  if (wasObserver) {
    // Refit now that the observer has stopped (the view may need to grow or shrink).
    heldView = null;
    renderScene();
  }
};
scene.svg.addEventListener('pointerup', endSceneDrag);
scene.svg.addEventListener('pointercancel', endSceneDrag);

function sceneMove(ev: PointerEvent) {
  const p = scene.toWorld(ev.clientX, ev.clientY);
  if (sceneDrag === 'observer') setBaseline(p.x);
  else if (sceneDrag === 'aim') aimAt(p.x, p.y);
  else if (sceneDrag === 'rim') {
    state.rim = Math.min(14, Math.max(6, p.y));
    renderScene();
  }
}

// Eyepiece: fine control. Dragging up looks (or raises the rim) higher.
let eyeDrag: { startY: number; from: number } | null = null;
const feetPerPixel = () => EYE_SPAN / eyepiece.svg.getBoundingClientRect().height;
eyepiece.svg.addEventListener('pointerdown', (ev) => {
  if (!canDragEyepiece()) return;
  const from = canAim() ? heightAt(state.baseline, state.eye, state.aim) : state.rim;
  eyeDrag = { startY: ev.clientY, from };
  eyepiece.svg.setPointerCapture(ev.pointerId);
});
eyepiece.svg.addEventListener('pointermove', (ev) => {
  if (!eyeDrag) return;
  const y = eyeDrag.from + (eyeDrag.startY - ev.clientY) * feetPerPixel();
  if (canAim()) {
    state.aim = angleTo(state.baseline, state.eye, y);
    renderScene();
  } else if (canAlign()) {
    state.rim = Math.min(14, Math.max(6, y));
    renderScene();
  }
});
const endEyeDrag = () => (eyeDrag = null);
eyepiece.svg.addEventListener('pointerup', endEyeDrag);
eyepiece.svg.addEventListener('pointercancel', endEyeDrag);
eyepiece.svg.addEventListener('keydown', (ev) => {
  if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
  const dir = ev.key === 'ArrowUp' ? 1 : -1;
  if (canAim()) {
    state.aim = Math.min(85 * 60, Math.max(0, state.aim + dir * (ev.shiftKey ? 10 : 1)));
    renderScene();
  } else if (canAlign()) {
    moveRim((dir * (ev.shiftKey ? 1 : 0.125)) / 12);
  } else return;
  ev.preventDefault();
});

// Redraw at the new pixel width when the layout changes (rotation, window resize).
let lastWidth = 0;
new ResizeObserver(() => {
  const w = Math.round(scene.svg.getBoundingClientRect().width);
  if (w !== lastWidth) {
    lastWidth = w;
    renderScene();
  }
}).observe(scene.svg.parentElement!);
narrowScreen.addEventListener('change', () => renderScene());

renderAll();
