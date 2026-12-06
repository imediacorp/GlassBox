/**
 * Build Your Own Castle Table.
 *
 * The root machine takes square root after square root of a number and of 10,
 * keeping a fixed number of figures, and divides the two leftovers over 1 to
 * estimate the logarithm. The learner estimates first, steps the roots and
 * watches the digits settle (and then rot), writes five figures into the book,
 * then builds a whole printed row and checks it against the table.
 *
 * ?x=2&d=10 sets the number and figures kept, so a video can link to a run.
 */
import '../../styles/workbook.css';
import '../../styles/chart.css';
import './briggs.css';
import { tables } from '../../engine/tables';
import { TableView } from '../../ui/tableView';
import { ErrorChart, sci } from './chart';
import { bestHalving, briggs, buildRow, errorParts, fixedToString, settled, toUnits, type ErrorParts, type Halving } from './model';

const $ = <T extends Element = HTMLElement>(sel: string) => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};

const MAX_N = 60;
const VALID = /^[1-9](\.\d{1,3})?$/;
const STAGES = ['estimate', 'roots', 'check', 'row'] as const;
type Stage = (typeof STAGES)[number];

// ------------------------------------------------------------------ state

const q = new URLSearchParams(location.search);
const startX = q.get('x') ?? '2';
const startD = Number(q.get('d'));
const state = {
  x: VALID.test(startX) ? startX : '2',
  digits: Number.isInteger(startD) && startD >= 6 && startD <= 30 ? startD : 10,
  n: 0,
  stage: 'estimate' as Stage,
  estimate: null as number | null,
  written: null as { units: number; n: number; digits: number } | null,
};
let run: Halving[] = [];
let parts: ErrorParts[] = [];

const reached = (s: Stage) => STAGES.indexOf(state.stage) >= STAGES.indexOf(s);
const D = () => state.digits - 1;

function recompute() {
  run = briggs(state.x, state.digits, MAX_N);
  parts = errorParts(state.x, run);
}

function writeUrl() {
  const u = new URL(location.href);
  u.searchParams.set('x', state.x);
  u.searchParams.set('d', String(state.digits));
  history.replaceState(null, '', u);
}

/** The printed cell for x: x has at most four figures, so it's an entry, not an interpolation. */
function bookCell(): { units: number; row: number; column: number } {
  const figures = Math.round(Number(state.x) * 1000);
  const i = figures - 1000;
  return { units: tables.log.cell(i), row: Math.floor(i / 10), column: i % 10 };
}

const fig5 = (u: number) => `.${String(u).padStart(5, '0')}`;

// ------------------------------------------------------------------ the machine

const ui = {
  x: $<HTMLInputElement>('#x'),
  xNote: $<HTMLOutputElement>('#x-note'),
  digits: $<HTMLInputElement>('#digits'),
  digitsOut: $<HTMLOutputElement>('#digits-out'),
  root1: $<HTMLButtonElement>('#root1'),
  root5: $<HTMLButtonElement>('#root5'),
  unroot: $<HTMLButtonElement>('#unroot'),
  roots: $('#roots'),
  rootsScroll: $('#roots-scroll'),
  machineLede: $('#machine-lede'),
  errorsLede: $('#errors-lede'),
  action: $('#action'),
  working: $('#working'),
  myRow: $('#my-row'),
};

ui.x.value = state.x;
ui.x.addEventListener('input', () => {
  const v = ui.x.value.trim();
  const ok = VALID.test(v);
  ui.x.setAttribute('aria-invalid', String(!ok));
  ui.xNote.textContent = ok ? '' : '1 to 9.999, up to four figures';
  if (!ok || v === state.x) return;
  state.x = v;
  state.n = 0;
  state.stage = 'estimate';
  state.estimate = null;
  state.written = null;
  recompute();
  writeUrl();
  render();
});

ui.digits.value = String(state.digits);
ui.digits.addEventListener('input', () => {
  state.digits = Number(ui.digits.value);
  recompute();
  writeUrl();
  render();
});

function step(by: number) {
  state.n = Math.max(0, Math.min(MAX_N, state.n + by));
  render();
}
ui.root1.addEventListener('click', () => step(1));
ui.root5.addEventListener('click', () => step(5));
ui.unroot.addEventListener('click', () => step(-1));

/** A root as written: the run of zeros after "1." faint, the leftover that matters bold. */
function rootHtml(r: bigint): string {
  const s = fixedToString(r, D());
  const m = /^1\.(0*)/.exec(s);
  if (!m || s.startsWith('1.') === false) return `<b>${s}</b>`;
  const head = `1.${m[1]}`;
  return `<span class="zeros">${head}</span><b>${s.slice(head.length)}</b>`;
}

function estimateHtml(i: number): string {
  const h = run[i]!;
  if (!Number.isFinite(h.estimate)) return '<span class="dead">—</span>';
  const s = h.estimate.toFixed(10);
  const prev = i > 0 && Number.isFinite(run[i - 1]!.estimate) ? run[i - 1]!.estimate.toFixed(10) : '';
  const k = prev ? settled(s, prev) : 0;
  return `<span class="settled">${s.slice(0, k)}</span><span class="moving">${s.slice(k)}</span>`;
}

function renderMachine() {
  ui.digitsOut.textContent = String(state.digits);
  const live = reached('roots');
  ui.root1.disabled = !live || state.n >= MAX_N;
  ui.root5.disabled = !live || state.n >= MAX_N;
  ui.unroot.disabled = !live || state.n === 0;
  const rows = run
    .slice(0, state.n + 1)
    .map(
      (h, i) =>
        `<tr${i === state.n ? ' class="now"' : ''}><td>${i}</td><td class="e">${estimateHtml(i)}</td><td class="r">${rootHtml(h.root)}</td><td class="r">${rootHtml(h.rootTen)}</td></tr>`,
    )
    .join('');
  ui.roots.innerHTML = `<thead><tr><th>Roots</th><th>log ${state.x} ≈ leftover ÷ leftover</th><th>${state.x} → </th><th>10 → </th></tr></thead><tbody>${rows}</tbody>`;
  ui.rootsScroll.scrollTop = ui.rootsScroll.scrollHeight;

  const h = run[state.n]!;
  ui.machineLede.innerHTML = !live
    ? 'Estimate first, in the workbook. Then start taking roots.'
    : !Number.isFinite(h.estimate)
      ? `After ${state.n} roots, the root of 10 has rounded to exactly 1 at ${state.digits} figures. Nothing is left to divide by: the rounding has eaten everything.`
      : state.n === 0
        ? `No roots yet: (${state.x} − 1) ÷ (10 − 1) is a poor guess. Each root pulls both numbers toward 1, where everything behaves like a straight line.`
        : `Bold digits are the leftover over 1, the only part that carries information. Each root leaves about a third of a digit less of it. In the log column, digits that stopped changing are dark; the ones still moving are faint.`;
}

// ------------------------------------------------------------------ the book and your row

const tableHost = $('#table-host');
const tableView = new TableView(tableHost, tables.log);

function renderBook() {
  const c = bookCell();
  const closed = !reached('check');
  tableHost.classList.toggle('closed', closed);
  tableHost.inert = closed;
  if (state.stage === 'row') tableView.show(c.row, { row: c.row });
  else tableView.show(c.row, closed ? {} : { row: c.row, column: c.column, cell: true });
}

function renderMyRow() {
  ui.myRow.hidden = state.stage !== 'row';
  if (state.stage !== 'row') return null;
  const c = bookCell();
  const rowNum = 100 + c.row;
  const cells = buildRow(rowNum, state.digits, state.n);
  const printed = tables.log.row(c.row).cells;
  let right = 0;
  const tds = cells
    .map((cell, i) => {
      const ok = cell.yours === printed[i];
      if (ok) right++;
      const yours = Number.isFinite(cell.yours) ? String(cell.yours).padStart(5, '0') : '—';
      return `<td class="${ok ? 'ok' : 'wrong'}" title="log ${cell.x}"><span class="yours">${yours}</span>${ok ? '' : `<span class="book">${String(printed[i]).padStart(5, '0')}</span>`}</td>`;
    })
    .join('');
  ui.myRow.innerHTML = `<p class="my-row-title">Your row ${rowNum}, by ${state.n} roots at ${state.digits} figures</p>
    <div class="book-scroll"><table class="book-table my-table"><thead><tr><th></th>${[...Array(10)].map((_, i) => `<th>${i}</th>`).join('')}</tr></thead>
    <tbody><tr><th>${rowNum}</th>${tds}</tr></tbody></table></div>
    <p class="my-row-score">${right} of 10 agree with the book${right < 10 ? '; red pencil shows the printed figures' : ''}.</p>`;
  return right;
}

// ------------------------------------------------------------------ the working

function renderWorking() {
  const items: string[] = [];
  const x = state.x;
  if (state.estimate !== null) items.push(`Estimate first: log ${x} ≈ <mark>${state.estimate}</mark>.`);
  if (reached('roots') && state.n > 0) {
    const h = run[state.n]!;
    const dStr = fixedToString(h.delta, D());
    const eStr = fixedToString(h.epsilon, D());
    items.push(
      `After ${state.n} square root${state.n === 1 ? '' : 's'}: <span class="eq">${x}<sup>1/${2 ** Math.min(state.n, 60) > 1e6 ? `2<sup>${state.n}</sup>` : 2 ** state.n}</sup></span> is 1 + ${dStr}, and 10's is 1 + ${eStr}.`,
    );
    items.push(
      Number.isFinite(h.estimate)
        ? `log ${x} ≈ <span class="eq">${dStr} ÷ ${eStr} = <mark>${h.estimate.toFixed(8)}</mark></span>`
        : `10's root is exactly 1 at ${state.digits} figures: there is nothing to divide by.`,
    );
    items.push(
      `Why it works: very close to 1, raising to a tiny power h is a straight line, so the leftover over 1 is about h × (natural log). Divide the two leftovers and h cancels, leaving ln ${x} ÷ ln 10, which is log ${x}. <span class="aside">no e, no calculus: Briggs only needed square roots and patience</span>`,
    );
  }
  if (state.written) {
    const c = bookCell();
    items.push(
      `Written in your book: log ${x} = <mark>${fig5(state.written.units)}</mark>, from ${state.written.n} roots at ${state.written.digits} figures. Castle prints <mark>${fig5(c.units)}</mark>.`,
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

function renderAction(right: number | null) {
  const box = ui.action;
  box.replaceChildren();
  const x = state.x;
  const truth = Math.log10(Number(x));

  if (state.stage === 'estimate') {
    const hint =
      x === '2'
        ? '2¹⁰ = 1024, just over 10³. So ten lots of log 2 make just over 3.'
        : 'Landmarks: log 2 ≈ 0.3, log 3 ≈ 0.48, log √10 = 0.5, log 5 ≈ 0.7. Logs of numbers from 1 to 10 run from 0 to 1.';
    box.innerHTML = `<p class="prompt">Before the machine runs: roughly what is log ${x}? One decimal place is plenty.</p>
      <p class="hint">${hint}</p>
      <div class="row"><input id="est" type="text" inputmode="decimal" autocomplete="off" aria-label="Your estimate of log ${x}" /></div>
      <p class="feedback" id="fb" hidden></p>`;
    const input = box.querySelector<HTMLInputElement>('#est')!;
    const go = () => {
      const v = Number(input.value);
      if (!input.value.trim() || !(v >= 0 && v <= 1)) {
        const fb = box.querySelector<HTMLElement>('#fb')!;
        fb.hidden = false;
        fb.textContent = 'Between 0 and 1: every number from 1 to 10 has a log in there.';
        return;
      }
      state.estimate = v;
      state.stage = 'roots';
      render();
    };
    input.addEventListener('keydown', (ev) => ev.key === 'Enter' && go());
    box.querySelector('.row')!.append(button('Start the machine', go));
    return;
  }

  if (state.stage === 'roots') {
    const h = run[state.n]!;
    const est = state.estimate!;
    const near = Math.abs(est - truth) <= 0.05;
    box.innerHTML = `<p>Your estimate, ${est}, is ${near ? 'right to the first decimal' : `off by ${Math.abs(est - truth).toFixed(2)}`}.</p>
      <p class="prompt">Take roots in the machine until you trust five figures, then write them in the book.</p>`;
    const can = state.n > 0 && Number.isFinite(h.estimate);
    const b = button(can ? `Write ${fig5(toUnits(h.estimate))} in the book` : 'Write five figures in the book', () => {
      state.written = { units: toUnits(h.estimate), n: state.n, digits: state.digits };
      state.stage = 'check';
      render();
    });
    b.disabled = !can;
    box.append(b);
    return;
  }

  if (state.stage === 'check') {
    const w = state.written!;
    const c = bookCell();
    const ok = w.units === c.units;
    const p = errorParts(x, briggs(x, w.digits, w.n))[w.n]!;
    const best = bestHalving(x, w.digits);
    const cause =
      Math.abs(p.straight) > Math.abs(p.rounding)
        ? `Most of the error was the straight-line step (${sci(p.straight)}): ${w.n} roots weren't enough to get close to 1.`
        : `Most of the error was rounding the roots (${sci(p.rounding)}): after ${w.n} roots the leftover had only a few figures left in it.`;
    box.innerHTML = `<p class="verdict">${ok ? 'Your figures match the book.' : `The book says ${fig5(c.units)}; you wrote ${fig5(w.units)}.`}</p>
      <p>Off by ${sci(p.straight + p.rounding)} in all. ${cause} At ${w.digits} figures the best you can do is ${best.n} roots, off by ${sci(best.error)}${best.error > 5e-6 ? ': not good enough to be sure of five figures. Keep more figures.' : '.'}</p>`;
    box.append(
      button('Build the whole row', () => {
        state.stage = 'row';
        render();
      }),
      button('Back to the machine', () => {
        state.stage = 'roots';
        state.written = null;
        render();
      }, true),
    );
    return;
  }

  // Building the row.
  const all = right === 10;
  box.innerHTML = all
    ? `<p class="verdict">Your row matches Castle's, all ten.</p>
       <p>Now do it nine hundred times. Briggs published logarithms of 1 to 20,000 and 90,000 to 100,000 to fourteen places in 1624; Adriaan Vlacq filled the gap to ten places four years later. Tables like Castle's were rounded and checked from theirs for three hundred years.</p>`
    : `<p class="prompt">The row uses the machine's settings. Change the figures kept and the number of roots until every cell agrees.</p>
       <p class="hint">At ${state.digits} figures, about ${bestHalving(state.x, state.digits).n} roots does best for this number.</p>`;
  box.append(
    button('Try another number', () => {
      ui.x.focus();
      ui.x.select();
    }, true),
  );
}

// ------------------------------------------------------------------ the chart

const chart = new ErrorChart($('#error-chart'), $('#error-table'));

function renderChart() {
  const ahead = reached('check');
  ui.errorsLede.textContent = ahead
    ? `The whole story at ${state.digits} figures: the error halves with each root while the straight line takes over, then climbs as rounding eats the leftover. The bottom of the V is the best this many figures can do.`
    : 'Each dot is one more root. Below the dashed line, the five figures you write will be right.';
  chart.set({ run, parts, current: state.n, ahead });
}

// ------------------------------------------------------------------ render

function render() {
  renderMachine();
  renderBook();
  const right = renderMyRow();
  renderWorking();
  renderAction(right);
  renderChart();
}

recompute();
writeUrl();
render();
