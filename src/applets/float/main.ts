/**
 * Today's Castle Table: the bridge from the book to the computer.
 *
 * Pick a machine (Castle's five figures, single or double precision) and a
 * number. Three experiments, each with an estimate first:
 *   the page:  where the machine's copy of the number first goes wrong;
 *   the drift: the total after adding it a million times;
 *   the slope: the step h that gives the best slope of log x at 2. The book
 *              opens here, because its difference column is this very sum.
 *
 * ?x=0.1&m=double sets the number and machine, so a video can link to a run.
 */
import '../../styles/workbook.css';
import '../../styles/chart.css';
import './float.css';
import { tables } from '../../engine/tables';
import { sci } from '../../ui/format';
import { TableView } from '../../ui/tableView';
import { DriftChart, SlopeChart, amount } from './chart';
import {
  DECIMAL,
  DRIFT_COUNT,
  H_EXPONENTS,
  MACHINES,
  TRUE_SLOPE,
  bestSlope,
  decToString,
  drift,
  exactDecimal,
  figuresRight,
  machine,
  mulDec,
  page,
  parseDec,
  roundDecString,
  sigFigures,
  slopeRun,
  store,
  type DriftPoint,
  type MachineId,
  type SlopeParts,
} from './model';

const $ = <T extends Element = HTMLElement>(sel: string) => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};

const STAGES = ['store', 'page', 'drift-est', 'drift', 'slope-est', 'slope', 'done'] as const;
type Stage = (typeof STAGES)[number];

/** Index into H_EXPONENTS for the step 10^-k. */
const hIndex = (k: number) => H_EXPONENTS.findIndex((p) => p === -k);

// ------------------------------------------------------------------ state

const q = new URLSearchParams(location.search);
const startX = q.get('x') ?? '0.1';
const startM = MACHINES.find((m) => m.id === q.get('m'))?.id ?? 'double';
const state = {
  x: DECIMAL.test(startX) ? startX : '0.1',
  m: startM as MachineId,
  stage: 'store' as Stage,
  guessFigure: null as number | 'exact' | null,
  guessTotal: null as number | null,
  guessStep: null as number | null,
  carry: false,
  /** Indexes into the slope run that have been tried, per machine. */
  tried: { book: [], single: [], double: [] } as Record<MachineId, number[]>,
  h: hIndex(3),
  /** For the run animation: how many drift points to show. */
  upto: Infinity,
};

const reached = (s: Stage) => STAGES.indexOf(state.stage) >= STAGES.indexOf(s);
const M = () => machine(state.m);
/** "Double precision" -> "double precision"; Castle keeps his capital. */
const lower = (name: string) => (name.startsWith('Castle') ? name : name[0]!.toLowerCase() + name.slice(1));

function writeUrl() {
  const u = new URL(location.href);
  u.searchParams.set('x', state.x);
  u.searchParams.set('m', state.m);
  history.replaceState(null, '', u);
}

const driftCache = new Map<string, DriftPoint[]>();
function driftFor(id: MachineId, carry: boolean) {
  const key = `${id}|${state.x}|${carry}`;
  let d = driftCache.get(key);
  if (!d) {
    d = drift(id, state.x, DRIFT_COUNT, carry);
    driftCache.set(key, d);
  }
  return d;
}

const slopeCache = new Map<MachineId, SlopeParts[]>();
function slopesFor(id: MachineId) {
  let s = slopeCache.get(id);
  if (!s) {
    s = slopeRun(id);
    slopeCache.set(id, s);
  }
  return s;
}

/** A total, without float noise past what the machine can hold. */
function totalText(v: number, id = state.m): string {
  if (id === 'single') {
    // A single holds a short binary fraction: show all of it.
    const [w = '0', f] = exactDecimal(v).split('.');
    return BigInt(w).toLocaleString('en-US') + (f ? `.${f}` : '');
  }
  const sig = id === 'book' ? 5 : 17;
  return Number(v.toPrecision(sig)).toLocaleString('en-US', { maximumFractionDigits: 12 });
}

/** x × 1,000,000, exactly, with commas. */
const million = (x: string) => {
  const [w = '0', f] = decToString(mulDec(parseDec(x), DRIFT_COUNT)).split('.');
  return BigInt(w).toLocaleString('en-US') + (f ? `.${f}` : '');
};

// ------------------------------------------------------------------ the machine's page

const ui = {
  machine: $('#machine'),
  x: $<HTMLInputElement>('#x'),
  xNote: $<HTMLOutputElement>('#x-note'),
  machineLede: $('#machine-lede'),
  pageView: $('#page-view'),
  line: $<SVGSVGElement>('#number-line'),
  readout: $('#readout'),
  working: $('#working'),
  action: $('#action'),
  driftLede: $('#drift-lede'),
  driftBody: $('#drift-body'),
  driftLegend: $('#drift-legend'),
  carry: $<HTMLInputElement>('#carry'),
  slopeLede: $('#slope-lede'),
  slopeBody: $('#slope-body'),
  h: $<HTMLInputElement>('#h'),
  hOut: $<HTMLOutputElement>('#h-out'),
};

ui.machine.innerHTML = MACHINES.map(
  (m) => `<button role="radio" data-m="${m.id}"><b>${m.name}</b><span>${m.keeps}</span></button>`,
).join('');
ui.machine.addEventListener('click', (ev) => {
  const b = (ev.target as HTMLElement).closest<HTMLButtonElement>('button[data-m]');
  if (!b) return;
  state.m = b.dataset.m as MachineId;
  clearInterval(anim);
  state.upto = Infinity;
  writeUrl();
  render();
});

ui.x.value = state.x;
ui.x.addEventListener('input', () => {
  const v = ui.x.value.trim();
  const ok = DECIMAL.test(v);
  ui.x.setAttribute('aria-invalid', String(!ok));
  ui.xNote.textContent = ok ? '' : 'a positive decimal, like 0.1 or 3.14159';
  if (!ok || v === state.x) return;
  state.x = v;
  clearInterval(anim);
  state.upto = Infinity;
  // A new number starts the estimate over, but a learner exploring the page keeps going.
  if (state.stage === 'store') state.guessFigure = null;
  writeUrl();
  render();
});

ui.carry.addEventListener('change', () => {
  state.carry = ui.carry.checked;
  render();
});

ui.h.value = String(state.h);
ui.h.addEventListener('input', () => {
  state.h = Number(ui.h.value);
  const t = state.tried[state.m];
  if (!t.includes(state.h)) t.push(state.h);
  render();
});

/** A decimal rounded to k figures, keeping trailing zeros so it shows all k. */
function toFigures(s: string, k: number): string {
  const r = roundDecString(s, k);
  const have = sigFigures(r).digits.replace(/^0$/, '').length;
  if (have >= k) return r;
  const pad = '0'.repeat(k - have);
  return r.includes('.') ? r + pad : sigFigures(r).exp + 1 >= k ? r : `${r}.${pad.slice(0, k - (sigFigures(r).exp + 1))}`;
}

function offBy(stored: string, error: number, k: number): string {
  const typed = toFigures(state.x, k);
  const read = toFigures(stored, k);
  return k === 1
    ? `${sci(error, 2)}. Even to one figure it reads ${read}.`
    : `${sci(error, 2)}. To ${k - 1} figure${k === 2 ? '' : 's'} it reads ${toFigures(stored, k - 1)}, same as yours. To ${k} it reads ${read}, not ${typed}.`;
}

/** Mark a decimal's figures: right ones dark, from the first wrong one on in red pencil. */
function markFigures(s: string, firstWrong: number | null): string {
  if (firstWrong === null) return `<span class="right">${s}</span>`;
  let count = 0;
  let started = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!;
    if (/\d/.test(c) && (started || c !== '0')) {
      started = true;
      count++;
      if (count === firstWrong) return `<span class="right">${s.slice(0, i)}</span><span class="wrong">${s.slice(i)}</span>`;
    }
  }
  return `<span class="right">${s}</span>`;
}

function renderMachine() {
  for (const b of ui.machine.querySelectorAll<HTMLButtonElement>('button')) b.setAttribute('aria-checked', String(b.dataset.m === state.m));
  const m = M();
  ui.machineLede.innerHTML = `${m.name} keeps ${m.keeps}, about ${m.figures} decimal figures. You meet it in ${m.where}.`;

  const open = reached('page');
  ui.pageView.classList.toggle('closed', !open);
  ui.pageView.inert = !open;
  const st = store(state.m, state.x);
  const pg = page(state.m, st);

  // The number line: the stored entry in the middle, its neighbours, and what you typed.
  const W = Math.max(280, Math.round(ui.line.getBoundingClientRect().width || 560));
  const H = 96;
  ui.line.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const toX = (u: number) => W / 2 + u * (W * 0.34);
  const dPrev = (st.value - Number(pg.prev)) / pg.gap;
  const typedU = open ? -st.error / pg.gap : 0;
  const tick = (u: number, label: string, cls: string) =>
    `<line class="${cls}" x1="${toX(u)}" x2="${toX(u)}" y1="38" y2="62"/><text class="tick-label ${cls}" x="${toX(u)}" y="80" text-anchor="middle">${label}</text>`;
  ui.line.innerHTML = [
    `<line class="axis-line" x1="8" x2="${W - 8}" y1="50" y2="50"/>`,
    tick(-dPrev, 'entry below', 'entry'),
    tick(1, 'entry above', 'entry'),
    tick(0, 'stored', 'stored'),
    `<g class="typed"><path d="M${toX(typedU)},44 l-6,-12 h12 z"/><text x="${toX(typedU)}" y="22" text-anchor="middle">${state.x}</text></g>`,
    `<text class="gap-label" x="${(toX(0) + toX(1)) / 2}" y="94" text-anchor="middle">gap ${sci(pg.gap, 2)}</text>`,
  ].join('');

  const range = state.m === 'book' ? `${sci(pg.lo, 0)} and ${sci(pg.hi, 0)}` : `${pg.lo} and ${pg.hi}`;
  ui.readout.innerHTML = `
    <dt>You typed</dt><dd>${state.x}</dd>
    <dt>It keeps</dt><dd class="exact">${markFigures(st.stored, st.firstWrong)}</dd>
    <dt>Off by</dt><dd>${st.error === 0 ? 'nothing: it’s an entry' : offBy(st.stored, st.error, st.firstWrong!)}</dd>
    <dt>This page</dt><dd>Between ${range} it has ${pg.count} entries, ${sci(pg.gap, 2)} apart. ${state.m === 'book' ? 'The next power of ten starts a page with steps ten times bigger.' : 'At the next power of two the gap doubles, like turning to a page with a bigger step.'}</dd>
    <dt>Either side</dt><dd class="exact">${pg.prev}<br>${pg.next}</dd>`;
}

// ------------------------------------------------------------------ the drift

const driftChart = new DriftChart($('#drift-chart'), $('#drift-table'));
let anim = 0;

/** Run the column over about a second and a half. A timer, not animation frames, so it finishes in a background tab. */
function runColumn() {
  clearInterval(anim);
  const n = driftFor(state.m, false).length;
  const t0 = performance.now();
  state.upto = 0;
  render();
  anim = window.setInterval(() => {
    const f = Math.min(1, (performance.now() - t0) / 1500);
    state.upto = Math.round(f * (n - 1));
    if (f < 1) renderDrift();
    else {
      clearInterval(anim);
      state.upto = Infinity;
      render();
    }
  }, 30);
}

function renderDrift() {
  const open = reached('drift');
  ui.driftBody.hidden = !open;
  if (!open) {
    ui.driftLede.textContent = reached('drift-est')
      ? 'Estimate the total in the workbook, then the column runs.'
      : 'A spreadsheet totalling a column rounds after every addition. Opens after the page.';
    return;
  }
  const plain = driftFor(state.m, false);
  const carried = state.carry ? driftFor(state.m, true) : null;
  const upto = Math.max(0, Math.min(state.upto, plain.length - 1));
  ui.driftLegend.hidden = !carried;
  ui.carry.checked = state.carry;
  const last = (carried ?? plain).at(-1)!;
  ui.driftLede.innerHTML =
    upto < plain.length - 1
      ? `Adding… ${plain[upto]!.n.toLocaleString('en-US')}`
      : `${M().name}${carried ? ', carrying the change,' : ''} says ${totalText(last.total)}. The true total is ${million(state.x)}.`;
  driftChart.set({ plain, carried, upto });
}

// ------------------------------------------------------------------ the slope

const slopeChart = new SlopeChart($('#slope-chart'), $('#slope-table'));

function renderSlope() {
  const open = reached('slope');
  ui.slopeBody.hidden = !open;
  if (!open) {
    ui.slopeLede.innerHTML = reached('slope-est')
      ? 'Guess the best step in the workbook first.'
      : 'Slope = (log(2 + h) − log 2) ÷ h. Big steps bend; small ones cancel. Opens after the drift.';
    return;
  }
  const run = slopesFor(state.m);
  const s = run[state.h]!;
  ui.h.value = String(state.h);
  ui.hOut.textContent = `= ${sci(s.h, 1)}`;
  const right = figuresRight(s.estimate, TRUE_SLOPE);
  ui.slopeLede.innerHTML =
    s.estimate === 0
      ? `At h = ${sci(s.h, 1)}, 2 + h rounds back to 2 on this machine. The difference is nothing, and so is the slope.`
      : `At h = ${sci(s.h, 1)} the slope comes out ${s.estimate.toPrecision(Math.min(12, M().figures + 2))}: ${right} figure${right === 1 ? '' : 's'} right. The true slope is ${TRUE_SLOPE.toPrecision(10)}.`;
  const tried = state.tried[state.m];
  if (!tried.includes(state.h)) tried.push(state.h);
  slopeChart.set({ run, tried, current: state.h, whole: state.stage === 'done' });
}

// ------------------------------------------------------------------ the book

const tableHost = $('#table-host');
const tableView = new TableView(tableHost, tables.log);
const ROW_200 = 100;

function renderBook() {
  const closed = !reached('slope');
  tableHost.classList.toggle('closed', closed);
  tableHost.inert = closed;
  tableView.show(ROW_200, closed ? {} : { row: ROW_200, column: 0, cell: true, also: { row: ROW_200, column: 1 } });
}

// ------------------------------------------------------------------ the working

function renderWorking() {
  const items: string[] = [];
  const st = store(state.m, state.x);
  if (state.guessFigure !== null) {
    items.push(
      `Guess: the machine's ${state.x} ${state.guessFigure === 'exact' ? 'is <mark>exact</mark>' : `first goes wrong at figure <mark>${state.guessFigure}</mark>`}.`,
    );
    items.push(
      `${M().name} keeps ${st.firstWrong === null ? `exactly ${state.x}` : `${state.x} wrong from figure <mark>${st.firstWrong}</mark>, off by ${sci(st.error, 2)}`}. <span class="aside">${state.m === 'book' ? 'decimal tables store decimals exactly, up to five figures' : 'binary tables store exactly only fractions over a power of two: ½, ¾, ⅝'}</span>`,
    );
  }
  if (state.guessTotal !== null) {
    items.push(`Guess for a million additions: <mark>${state.guessTotal.toLocaleString('en-US')}</mark>.`);
    if (reached('drift') && state.upto === Infinity) {
      const last = driftFor(state.m, false).at(-1)!;
      items.push(`${M().name} added it up to <mark>${totalText(last.total)}</mark>, off by ${amount(last.error)}.`);
    }
  }
  if (state.guessStep !== null) {
    items.push(`Guess for the best step: h = <mark>10<sup>−${state.guessStep}</sup></mark>.`);
  }
  if (reached('slope')) {
    items.push(
      `Castle's row 200 is this sum: log 2.01 − log 2.00 = .30320 − .30103 = .00217, over a step of 0.01, gives a slope of <mark>0.217</mark>. The book's difference columns are this slope, averaged along the row and written in units of the fifth figure. <span class="aside">the true slope is ${TRUE_SLOPE.toPrecision(6)}</span>`,
    );
  }
  if (state.stage === 'done') {
    const b = bestSlope(state.m);
    items.push(
      `Best step on ${M().name}: h = <mark>${sci(b.h, 1)}</mark>, giving ${figuresRight(b.estimate, TRUE_SLOPE)} figures of a machine that keeps about ${M().figures}.`,
    );
  }
  ui.working.innerHTML = items.map((i) => `<li>${i}</li>`).join('');
}

// ------------------------------------------------------------------ the action box

function button(label: string, onClick: () => void, quiet = false) {
  const b = document.createElement('button');
  b.className = quiet ? 'btn quiet' : 'btn';
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

function feedback(box: HTMLElement, text: string) {
  const fb = box.querySelector<HTMLElement>('.feedback')!;
  fb.hidden = false;
  fb.textContent = text;
}

function go(stage: Stage) {
  state.stage = stage;
  render();
}

function renderAction() {
  const box = ui.action;
  box.replaceChildren();
  const m = M();
  const st = store(state.m, state.x);

  if (state.stage === 'store') {
    box.innerHTML = `<p class="prompt">${m.name} stores the number you type, ${state.x}. Round its copy to 1 figure, 2, 3 and so on: at which figure does it stop reading ${state.x}?</p>
      <p class="hint">It keeps about ${m.figures} figures. But ${m.id === 'book' ? 'a decimal table holds some numbers exactly' : 'in binary, 1/10 never ends, the way 1/3 never ends in decimal'}.</p>
      <div class="row"><input id="g" type="number" min="1" max="30" step="1" aria-label="Figure where it first goes wrong" /></div>
      <p class="feedback" hidden></p>`;
    const input = box.querySelector<HTMLInputElement>('#g')!;
    const submit = () => {
      const v = Number(input.value);
      if (!Number.isInteger(v) || v < 1 || v > 30) return feedback(box, 'A figure number from 1 to 30, or say it’s exact.');
      state.guessFigure = v;
      go('page');
    };
    input.addEventListener('keydown', (ev) => ev.key === 'Enter' && submit());
    box.querySelector('.row')!.append(
      button('Check', submit),
      button('It’s exact', () => {
        state.guessFigure = 'exact';
        go('page');
      }, true),
    );
    return;
  }

  if (state.stage === 'page') {
    const g = state.guessFigure;
    const right = g === 'exact' ? st.firstWrong === null : g === st.firstWrong;
    const near = typeof g === 'number' && st.firstWrong !== null && Math.abs(g - st.firstWrong) <= 2;
    box.innerHTML = `<p class="verdict">${right ? 'Right.' : near ? 'Close.' : 'Not quite.'} ${st.firstWrong === null ? `${m.name} keeps ${state.x} exactly.` : `Its copy is right for ${st.firstWrong - 1} figures and wrong from figure ${st.firstWrong}.`}</p>
      <p>Look at the page: the machine only has the entries either side. Try the other machines, and numbers like 0.5, 0.75, 3.14159 or 94. Which are exact on which machine?</p>`;
    box.append(button('Next: add it up a million times', () => go('drift-est')));
    return;
  }

  if (state.stage === 'drift-est') {
    box.innerHTML = `<p class="prompt">Add ${state.x} to a running total a million times, rounding every sum to ${lower(m.name)}'s entries. What total does it show?</p>
      <p class="hint">Exactly, it's ${million(state.x)}. Each addition is rounded at the size of the total, not the size of ${state.x}.</p>
      <div class="row"><input id="g" type="number" step="any" aria-label="Your estimate of the total" /></div>
      <p class="feedback" hidden></p>`;
    const input = box.querySelector<HTMLInputElement>('#g')!;
    const submit = () => {
      const v = Number(input.value);
      if (!input.value.trim() || !Number.isFinite(v) || v < 0) return feedback(box, 'A total, as a number.');
      state.guessTotal = v;
      state.stage = 'drift';
      runColumn();
    };
    input.addEventListener('keydown', (ev) => ev.key === 'Enter' && submit());
    box.querySelector('.row')!.append(button('Run the column', submit));
    return;
  }

  if (state.stage === 'drift') {
    if (state.upto !== Infinity) {
      box.innerHTML = '<p>Adding up the column…</p>';
      return;
    }
    const plain = driftFor(state.m, false);
    const last = plain.at(-1)!;
    const truth = last.total - last.error;
    const stalled = last.total < truth * 0.5;
    const stallAt = stalled ? plain.find((p, i) => i > 0 && p.total === plain[i - 1]!.total)?.total : null;
    const why = stalled
      ? `It stopped counting at ${totalText(stallAt ?? last.total)}: there the gap between entries is more than twice ${state.x}, so every addition rounds straight back.`
      : Math.abs(last.error) === 0
        ? `Not a thing lost: ${state.x} and every total on the way are entries.`
        : `Every addition rounds to the nearest entry at the size of the total. The little losses don't cancel; they lean the same way for long stretches, and they add up.`;
    box.innerHTML = `<p class="verdict">You guessed ${state.guessTotal!.toLocaleString('en-US')}; ${lower(m.name)} says ${totalText(last.total)}.</p>
      <p>${why}</p>
      <p>Tick <i>carry the lost change</i> under the chart: after each addition, work out what the rounding dropped and add it back into the next one. Accountants do this with pennies.</p>`;
    box.append(button('Next: a slope', () => go('slope-est')));
    return;
  }

  if (state.stage === 'slope-est') {
    const opts = Array.from({ length: 15 }, (_, i) => i + 1)
      .map((k) => `<option value="${k}"${k === 3 ? ' selected' : ''}>10⁻${String(k).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)]!)}</option>`)
      .join('');
    box.innerHTML = `<p class="prompt">The slope of the log curve at 2 is (log(2 + h) − log 2) ÷ h, as h gets small. On ${lower(m.name)}, which step gives the most figures?</p>
      <p class="hint">Too big and the curve bends inside the step. Too small and log(2 + h) and log 2 agree in nearly every figure, so their difference has almost none left.</p>
      <div class="row"><label>h = <select id="g" aria-label="Your best step">${opts}</select></label></div>`;
    box.querySelector('.row')!.append(
      button('Open the book', () => {
        state.guessStep = Number(box.querySelector<HTMLSelectElement>('#g')!.value);
        state.h = hIndex(state.guessStep);
        go('slope');
      }),
    );
    return;
  }

  if (state.stage === 'slope') {
    const run = slopesFor(state.m);
    const mine = run[hIndex(state.guessStep!)]!;
    box.innerHTML = `<p>Your step, 10<sup>−${state.guessStep}</sup>, gives ${figuresRight(mine.estimate, TRUE_SLOPE)} figures right.</p>
      <p class="prompt">Slide the step and find the best one. Watch the figures right climb, then fall.</p>`;
    box.append(button('Show the whole curve', () => go('done')));
    return;
  }

  // Done: the three machines side by side.
  const rows = MACHINES.map((mm) => {
    const s = store(mm.id, state.x);
    const d = driftFor(mm.id, false).at(-1)!;
    const b = bestSlope(mm.id);
    return `<tr${mm.id === state.m ? ' class="here"' : ''}><th>${mm.name}</th><td>${s.firstWrong === null ? 'exact' : `figure ${s.firstWrong}`}</td><td>${totalText(d.total, mm.id)}</td><td>${sci(b.h, 0)}</td><td>${figuresRight(b.estimate, TRUE_SLOPE)} of ~${mm.figures}</td></tr>`;
  }).join('');
  box.innerHTML = `<p class="verdict">The bottom of the V is the best a machine can do: a little under half its figures, at a step near the square root of its rounding.</p>
    <p>That's Briggs' lesson again. Each step that subtracts nearly equal numbers spends figures, and no machine has figures to spare.</p>
    <div class="book-scroll"><table class="budget summary"><thead><tr><th></th><th>${state.x} wrong from</th><th>A million of them</th><th>Best h</th><th>Slope figures</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="hint">The habit is the book's: know how many figures you were given, how many each step costs, and estimate before you trust what's printed.</p>`;
  box.append(
    button('Start again with another number', () => {
      state.stage = 'store';
      state.guessFigure = state.guessTotal = state.guessStep = null;
      state.carry = false;
      state.tried = { book: [], single: [], double: [] };
      render();
      ui.x.focus();
      ui.x.select();
    }, true),
  );
}

// ------------------------------------------------------------------ render

function render() {
  renderMachine();
  renderBook();
  renderWorking();
  renderAction();
  renderDrift();
  renderSlope();
}

new ResizeObserver(() => renderMachine()).observe(ui.line);
writeUrl();
render();
