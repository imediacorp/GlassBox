/**
 * The Mean Difference Microscope.
 *
 * Pick a table and an argument. The book page shows the two printed entries
 * either side; the learner interpolates first, then the book shows its mean
 * differences. The microscope zooms from the whole table down to a single step
 * until the curve is a straight line, and the gap plot shows how far the book's
 * straight line misses, in units of the fifth figure.
 *
 * State lives in the URL (?t=tan&n=1594&z=0.5) so a video description can link
 * straight to the exact look-up.
 */
import '../../styles/workbook.css';
import '../../styles/chart.css';
import './microscope.css';
import { TableView } from '../../ui/tableView';
import {
  PRESETS,
  TABLE_CHOICES,
  logArgToN,
  parseUnits,
  rowAverageErrors,
  rowErrors,
  sag,
  stepAt,
  tableFor,
  trigArgToN,
  type Step,
  type TableId,
} from './model';
import { CurvePlot, FailurePlot, GapPlot } from './plots';

const $ = <T extends Element = HTMLElement>(sel: string) => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};

// ------------------------------------------------------------------ state

const state = {
  table: 'sin' as TableId,
  n: PRESETS[0]!.n,
  /** 0 = whole table, 1 = a single step. Start wide enough to see the curve bend. */
  zoom: 0.2,
  practice: true,
  revealed: false,
  guess: null as number | null,
  feedback: null as { text: string; ok: boolean } | null,
  showRowAvg: true,
};

readUrl();

function readUrl() {
  const q = new URLSearchParams(location.search);
  const t = q.get('t');
  if (t === 'sin' || t === 'log' || t === 'tan') state.table = t;
  const n = Number(q.get('n'));
  if (q.has('n') && Number.isInteger(n) && n >= 0 && n <= tableFor(state.table).maxN) state.n = n;
  else if (t) state.n = PRESETS.find((p) => p.table === state.table)!.n;
  const z = Number(q.get('z'));
  if (q.has('z') && z >= 0 && z <= 1) state.zoom = z;
}

function writeUrl() {
  const q = new URLSearchParams({ t: state.table, n: String(state.n), z: state.zoom.toFixed(3) });
  history.replaceState(null, '', `${location.pathname}?${q}`);
}

const table = () => tableFor(state.table);
const PREFIX: Record<TableId, string> = { sin: 'sin', log: 'log', tan: 'tan' };
const argText = (n: number) => `${PREFIX[state.table]} ${table().spec.formatArgument(n)}`;
const fv = (units: number) => table().spec.formatValue(units);
const needsTurn = (s: Step) => state.practice && !state.revealed && s.trace.k > 0;

// ------------------------------------------------------------------ views

const ui = {
  choice: $('#table-choice'),
  argFields: $('#arg-fields'),
  slider: $<HTMLInputElement>('#arg-slider'),
  presets: $('#presets'),
  tableHost: $('#table-host'),
  working: $('#working'),
  action: $('#action'),
  practice: $<HTMLInputElement>('#practice'),
  zoom: $<HTMLInputElement>('#zoom'),
  zoomReadout: $('#zoom-readout'),
  gapLede: $('#gap-lede'),
  gapLegendRowAvg: $('#gap-legend .row-avg-key'),
  rowAvg: $<HTMLInputElement>('#row-avg'),
  rowAvgToggle: $('.row-avg-toggle'),
  failLede: $('#fail-lede'),
  failLegend: $('#fail-legend'),
};

const curve = new CurvePlot($('#curve'));
const gapPlot = new GapPlot($('#gap'));
const failure = new FailurePlot($('#failure'), (row) => {
  // Keep the same place within the row, just move to the row clicked.
  const t = table();
  const span = t.spec.columns * t.spec.subdivisions;
  setN(row * span + (state.n % span));
});

let tableView = new TableView(ui.tableHost, table());
let tableViewFor: TableId = state.table;

ui.choice.innerHTML = TABLE_CHOICES.map(
  (c) => `<button role="radio" data-table="${c.id}" aria-checked="false">${c.name}</button>`,
).join('');
ui.presets.innerHTML = PRESETS.map(
  (p, i) => `<button data-preset="${i}" title="${p.note}">${p.label}</button>`,
).join('');

// ------------------------------------------------------------------ rendering

function renderControls() {
  ui.choice.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
    const on = b.dataset.table === state.table;
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
  });
  const t = table();
  ui.slider.max = String(t.maxN);
  ui.slider.value = String(state.n);
  ui.slider.setAttribute('aria-valuetext', argText(state.n));

  // Argument fields: rebuilt only when the table kind changes, so typing isn't interrupted.
  const kind = state.table === 'log' ? 'log' : 'trig';
  if (ui.argFields.dataset.kind !== kind) {
    ui.argFields.dataset.kind = kind;
    ui.argFields.innerHTML =
      kind === 'log'
        ? `<span>log</span><input class="wide" id="arg-x" type="number" min="1" max="9.9999" step="0.0001" aria-label="Number, 1 to 9.9999"/>`
        : `<span id="arg-fn"></span><input id="arg-deg" type="number" min="0" max="89" step="1" aria-label="Degrees"/><span>°</span>` +
          `<input id="arg-min" type="number" min="0" max="59" step="1" aria-label="Minutes"/><span>′</span>`;
  }
  const active = document.activeElement;
  if (kind === 'log') {
    const x = ui.argFields.querySelector<HTMLInputElement>('#arg-x')!;
    if (active !== x) x.value = (1 + state.n / 1e4).toFixed(4);
    x.removeAttribute('aria-invalid');
  } else {
    ui.argFields.querySelector('#arg-fn')!.textContent = PREFIX[state.table];
    const d = ui.argFields.querySelector<HTMLInputElement>('#arg-deg')!;
    const m = ui.argFields.querySelector<HTMLInputElement>('#arg-min')!;
    if (active !== d) d.value = String(Math.floor(state.n / 60));
    if (active !== m) m.value = String(state.n % 60);
    d.removeAttribute('aria-invalid');
    m.removeAttribute('aria-invalid');
  }
  ui.practice.checked = state.practice;
  const local = t.spec.differences === 'local';
  ui.rowAvgToggle.hidden = !local;
  ui.gapLegendRowAvg.hidden = !(local && state.showRowAvg);
  ui.rowAvg.checked = state.showRowAvg;
  ui.failLegend.hidden = !local;
}

function renderBook(s: Step) {
  if (tableViewFor !== state.table) {
    tableView = new TableView(ui.tableHost, table());
    tableViewFor = state.table;
  }
  const C = table().spec.columns;
  const next = s.cellIndex + 1;
  const nextRow = Math.floor(next / C);
  tableView.show(s.trace.row, {
    row: s.trace.row,
    column: s.trace.column,
    cell: true,
    also: s.trace.k > 0 && nextRow < table().rowCount ? { row: nextRow, column: next % C } : undefined,
    k: s.trace.k > 0 ? s.trace.k : undefined,
    hideParts: needsTurn(s),
  });
}

function renderWorking(s: Step) {
  const t = table();
  const spec = t.spec;
  const S = spec.subdivisions;
  const { trace, here, next } = s;
  const items: string[] = [];
  const stepSize = next - here;

  items.push(
    `${argText(trace.n)}: row <b>${t.row(trace.row).label}</b>, column <b>${spec.columnLabel(trace.column)}</b> → <span class="eq">${fv(here)}</span>` +
      (trace.k === 0 ? '' : ` <span class="aside">That's the entry for ${spec.formatArgument(trace.cellN)}.</span>`),
  );

  if (trace.k === 0) {
    items.push(
      `Nothing left over: the book prints this one directly, <mark>${fv(trace.result)}</mark>.<span class="aside">The only error is rounding to five figures.</span>`,
    );
  } else {
    const kName = state.table === 'log' ? `the fifth figure, ${trace.k},` : `${trace.k}′`;
    items.push(
      `Next entry, ${spec.formatArgument(trace.cellN + S)}: <span class="eq">${fv(next)}</span>. The step is <b>${stepSize}</b>.` +
        `<span class="aside">${kName} takes you ${trace.k}/${S} of the way across.</span>`,
    );
    if (!needsTurn(s)) {
      const row = t.row(trace.row);
      const how =
        spec.differences === 'row'
          ? `This row's mean difference for ${spec.meanDiffLabel(trace.k)} is <b>${trace.meanDiff}</b>.<span class="aside">The row's average step, ${row.difference.toFixed(1)}, × ${trace.k}/${S}, rounded. Here the step is ${stepSize}, so a straight line across it would add ${((stepSize * trace.k) / S).toFixed(1)}.</span>`
          : `${trace.k}/${S} of the step ${stepSize} is ${((stepSize * trace.k) / S).toFixed(1)}: add <b>${trace.meanDiff}</b>.<span class="aside">${
              row.maxInterpolationError > 3
                ? "The book prints no differences in this row: the curve bends too sharply. This is what you'd get if you tried."
                : "Tangents use the step itself; one average per row isn't good enough (see below)."
            }</span>`;
      items.push(how);
      items.push(`<span class="eq">${fv(here)} + ${trace.meanDiff} → <mark>${fv(trace.result)}</mark></span>`);
    }
  }

  if (!needsTurn(s)) {
    const err = trace.error;
    const verdict =
      Math.abs(err) <= 0.5
        ? 'As good as five printed figures can be.'
        : Math.abs(err) <= 2
          ? 'Within a unit or two: the price of rounding the differences.'
          : 'The straight line has failed here.';
    items.push(
      `True value: <span class="eq">${(trace.exact / spec.scale).toFixed(8)}</span>. The book is <b>${signedText(err)}</b> in the fifth figure.<span class="aside">${verdict}</span>`,
    );
    if (state.guess !== null) {
      const d = state.guess - trace.result;
      // Rounding the mean difference can leave the book further from the truth than a careful learner.
      const closer = Math.abs(state.guess - trace.exact) < Math.abs(trace.result - trace.exact);
      items.push(
        `You said <span class="eq">${fv(state.guess)}</span>: ${d === 0 ? "the book's answer exactly" : `${signedText(d, 0)} from the book`}.` +
          (closer ? `<span class="aside">And closer to the truth than the book: it rounds its mean differences, you didn't have to.</span>` : ''),
      );
    }
  }
  ui.working.innerHTML = items.map((i) => `<li>${i}</li>`).join('');
}

function renderAction(s: Step) {
  if (!needsTurn(s)) {
    ui.action.hidden = true;
    ui.action.innerHTML = '';
    return;
  }
  ui.action.hidden = false;
  const S = table().spec.subdivisions;
  const fb = state.feedback
    ? `<p class="feedback${state.feedback.ok ? ' ok' : ''}" role="status">${state.feedback.text}</p>`
    : '';
  ui.action.innerHTML = `<p class="prompt">Your turn: ${s.trace.k}/${S} of the way from ${fv(s.here)} to ${fv(s.next)}. What does that give, to five figures?</p>
    <form class="row"><input type="text" inputmode="decimal" name="v" autocomplete="off" placeholder="${fv(s.here)}" aria-label="Your interpolated value"/>
    <button class="btn">Check</button><button type="button" class="btn quiet" data-act="show">Show me</button></form>${fb}`;
}

// The whole table runs to the last printed argument (89° 59′, not 90°, where tan is infinite).
function zoomWindow(): { from: number; to: number } {
  const t = table();
  const W0 = t.maxN;
  const Wmin = 1.4 * t.spec.subdivisions;
  const w = W0 * (Wmin / W0) ** state.zoom;
  let from = state.n - w / 2;
  from = Math.max(0, Math.min(W0 - w, from));
  return { from, to: from + w };
}

function zoomFor(width: number): number {
  const t = table();
  const W0 = t.maxN;
  const Wmin = 1.4 * t.spec.subdivisions;
  return Math.max(0, Math.min(1, Math.log(width / W0) / Math.log(Wmin / W0)));
}

function renderScope(s: Step) {
  const t = table();
  const spec = t.spec;
  const { from, to } = zoomWindow();
  ui.zoom.value = String(Math.round(state.zoom * 1000));
  curve.update({ step: s, from, to });

  const bend = curve.bend();
  const look =
    bend < 0.003
      ? 'To the eye, a straight line.'
      : bend < 0.03
        ? 'Nearly straight.'
        : 'Plainly curved.';
  ui.zoomReadout.innerHTML = `Showing ${spec.formatArgument(Math.round(from))} to ${spec.formatArgument(Math.round(to))}. The curve strays <b>${pct(bend)}</b> of the window's height from a straight line across it. ${look}`;
  ui.zoom.setAttribute('aria-valuetext', `${spec.formatArgument(Math.round(from))} to ${spec.formatArgument(Math.round(to))}`);

  const local = spec.differences === 'local';
  gapPlot.update(s, local && state.showRowAvg);
  const sg = sag(t, s.trace.cellN);
  ui.gapLede.innerHTML =
    `Across this step, ${spec.formatArgument(s.trace.cellN)} to ${spec.formatArgument(s.trace.cellN + spec.subdivisions)}, the curve strays at most <b>${sg < 0.05 ? sg.toFixed(3) : sg.toFixed(sg < 10 ? 2 : 0)}</b> in the fifth figure from the straight line through its ends. ` +
    (sg < 0.5
      ? 'That is less than the rounding of the printed figures themselves, which is why a straight line is good enough here.'
      : 'That is more than the rounding of the printed figures: a straight line is no longer good enough.') +
    ' Halve the step and the sag falls to a quarter.';
}

const failureCache = new Map<TableId, { own: number[]; rowAvg: number[] | null }>();
function renderFailure(s: Step) {
  const t = table();
  let data = failureCache.get(state.table);
  if (!data) {
    data = { own: rowErrors(t), rowAvg: t.spec.differences === 'local' ? rowAverageErrors(t) : null };
    failureCache.set(state.table, data);
  }
  failure.update({ table: t, own: data.own, rowAvg: data.rowAvg, currentRow: s.trace.row });
  if (data.rowAvg) {
    const firstAvg = data.rowAvg.findIndex((u) => u > 2);
    const firstOwn = data.own.findIndex((u) => u > 2);
    ui.failLede.innerHTML = `Tangents steepen fast. One block of mean differences per row (dashed) is off by more than 2 from <b>${firstAvg}°</b>. Taking proportional parts of each step (solid), as five-figure books do for tangents, holds through <b>${firstOwn - 1}°</b>; after that no straight line is good enough, and the book stops printing differences. Click a row to go there.`;
  } else {
    const worst = Math.max(...data.own);
    ui.failLede.innerHTML = `The worst error from interpolating with this table's mean differences, row by row. It never exceeds <b>${worst}</b> in the fifth figure: for ${state.table === 'log' ? 'logarithms' : 'sines'} a straight line is good enough everywhere. Click a row to go there.`;
  }
}

function render() {
  const s = stepAt(table(), state.n);
  renderControls();
  renderBook(s);
  renderWorking(s);
  renderAction(s);
  renderScope(s);
  renderFailure(s);
  writeUrl();
}

function pct(x: number): string {
  const p = x * 100;
  return p < 0.1 ? `${p.toFixed(3)}%` : p < 10 ? `${p.toFixed(1)}%` : `${Math.round(p)}%`;
}

function signedText(u: number, places = 1): string {
  const r = Number(u.toFixed(places));
  return r === 0 ? '0' : `${r > 0 ? '+' : '−'}${Math.abs(r).toFixed(places)}`;
}

// ------------------------------------------------------------------ transitions

function setN(n: number) {
  const t = table();
  const clamped = Math.max(0, Math.min(t.maxN, Math.round(n)));
  if (clamped === state.n) return;
  state.n = clamped;
  state.revealed = false;
  state.guess = null;
  state.feedback = null;
  render();
}

function setTable(id: TableId) {
  if (id === state.table) return;
  state.table = id;
  state.n = PRESETS.find((p) => p.table === id)!.n;
  state.revealed = false;
  state.guess = null;
  state.feedback = null;
  render();
}

function checkGuess(text: string) {
  const s = stepAt(table(), state.n);
  const u = parseUnits(text, table().spec.scale);
  if (u === null) {
    state.feedback = { ok: false, text: `Type five figures, like ${fv(s.here)}.` };
    return renderAction(s);
  }
  const d = u - s.trace.result;
  if (Math.abs(d) <= 1) {
    state.guess = u;
    state.revealed = true;
    state.feedback = null;
  } else {
    const S = table().spec.subdivisions;
    state.feedback = {
      ok: false,
      text:
        Math.abs(u - s.here) > Math.abs(s.next - s.here) * 2
          ? `That's not between the two entries. Start from ${fv(s.here)} and add part of the step.`
          : `Not quite (${signedText(d, 0)} from the book). Take ${s.trace.k}/${S} of the step, ${s.next - s.here}, and add it to ${fv(s.here)}.`,
    };
  }
  render();
  if (!state.revealed) ui.action.querySelector<HTMLInputElement>('input')?.focus();
}

// ------------------------------------------------------------------ input

ui.choice.addEventListener('click', (ev) => {
  const b = (ev.target as Element).closest<HTMLButtonElement>('button[data-table]');
  if (b) setTable(b.dataset.table as TableId);
});
ui.choice.addEventListener('keydown', (ev) => {
  if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
  const ids = TABLE_CHOICES.map((c) => c.id);
  const i = ids.indexOf(state.table);
  const next = ids[(i + (ev.key === 'ArrowRight' ? 1 : ids.length - 1)) % ids.length]!;
  setTable(next);
  ui.choice.querySelector<HTMLButtonElement>(`[data-table="${next}"]`)?.focus();
  ev.preventDefault();
});

ui.presets.addEventListener('click', (ev) => {
  const b = (ev.target as Element).closest<HTMLButtonElement>('button[data-preset]');
  if (!b) return;
  const p = PRESETS[Number(b.dataset.preset)]!;
  state.table = p.table;
  state.n = -1; // force a reset in setN
  setN(p.n);
});

ui.slider.addEventListener('input', () => setN(Number(ui.slider.value)));

ui.argFields.addEventListener('input', (ev) => {
  const input = ev.target as HTMLInputElement;
  let n: number | null;
  if (state.table === 'log') {
    n = logArgToN(Number(input.value));
  } else {
    const d = ui.argFields.querySelector<HTMLInputElement>('#arg-deg')!;
    const m = ui.argFields.querySelector<HTMLInputElement>('#arg-min')!;
    const dv = Number(d.value);
    const mv = Number(m.value);
    n = Number.isInteger(dv) && Number.isInteger(mv) && mv >= 0 && mv < 60 ? trigArgToN(dv, mv) : null;
  }
  if (input.value === '' || n === null) {
    input.setAttribute('aria-invalid', 'true');
    return;
  }
  setN(n);
});

ui.zoom.addEventListener('input', () => {
  state.zoom = Number(ui.zoom.value) / 1000;
  renderScope(stepAt(table(), state.n));
  writeUrl();
});

document.querySelector('.zoom-buttons')!.addEventListener('click', (ev) => {
  const b = (ev.target as Element).closest<HTMLButtonElement>('button[data-zoom]');
  if (!b) return;
  const spec = table().spec;
  const width = { table: table().maxN, row: spec.columns * spec.subdivisions * 1.15, step: 1.4 * spec.subdivisions }[
    b.dataset.zoom as 'table' | 'row' | 'step'
  ];
  animateZoom(zoomFor(width));
});

let zoomFrame = 0;
function animateZoom(target: number) {
  cancelAnimationFrame(zoomFrame);
  const start = state.zoom;
  const t0 = performance.now();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick = (t: number) => {
    const f = reduce ? 1 : Math.min(1, (t - t0) / 700);
    state.zoom = start + (target - start) * (1 - (1 - f) ** 3);
    renderScope(stepAt(table(), state.n));
    if (f < 1) zoomFrame = requestAnimationFrame(tick);
    else writeUrl();
  };
  zoomFrame = requestAnimationFrame(tick);
}

ui.practice.addEventListener('change', () => {
  state.practice = ui.practice.checked;
  render();
});

ui.rowAvg.addEventListener('change', () => {
  state.showRowAvg = ui.rowAvg.checked;
  render();
});

ui.action.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const input = (ev.target as HTMLFormElement).elements.namedItem('v') as HTMLInputElement;
  checkGuess(input.value);
});
ui.action.addEventListener('click', (ev) => {
  const b = (ev.target as Element).closest<HTMLButtonElement>('[data-act="show"]');
  if (!b) return;
  state.revealed = true;
  state.feedback = null;
  render();
});

// Plots are drawn at their real pixel width: redraw when the layout changes.
let lastWidth = 0;
new ResizeObserver(() => {
  const w = Math.round($('#curve').getBoundingClientRect().width);
  if (w !== lastWidth) {
    lastWidth = w;
    const s = stepAt(table(), state.n);
    renderScope(s);
    renderFailure(s);
  }
}).observe($('.scope'));

render();
