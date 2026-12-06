/**
 * Characteristic First.
 *
 * Each problem goes: estimate the answer; give every number's characteristic
 * (the book stays shut until you do); read the mantissas; combine the logs with
 * the book's bar arithmetic and say what the answer's characteristic is; read
 * the digits back out of the table; place the decimal point. The ruler shows
 * the same thing in pictures: a characteristic is which band a number is in.
 *
 * ?p=fold opens a problem directly, so a video can link to it.
 */
import '../../styles/workbook.css';
import '../../styles/chart.css';
import './characteristic.css';
import { tables } from '../../engine/tables';
import { TableView, type TableHighlight } from '../../ui/tableView';
import {
  PROBLEMS,
  UNIT,
  barHtml,
  charHtml,
  fromUnits,
  judgeEstimate,
  opLabel,
  placePoint,
  solve,
  toUnits,
  type Problem,
  type Solution,
  type TermWork,
} from './model';
import { renderRuler } from './ruler';

const $ = <T extends Element = HTMLElement>(sel: string) => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};

const STAGES = ['estimate', 'chars', 'lookup', 'combine', 'point', 'done'] as const;
type Stage = (typeof STAGES)[number];

// ------------------------------------------------------------------ state

const startId = new URLSearchParams(location.search).get('p');
const state = {
  problem: PROBLEMS.find((p) => p.id === startId) ?? PROBLEMS[0]!,
  stage: 'estimate' as Stage,
  estimate: null as number | null,
  chars: [] as string[],
  charsWrong: [] as boolean[],
  showedChars: false,
  answerChar: '',
  answerWrong: false,
  showedAnswer: false,
  pointWrong: null as number | null,
  /** Which number's look-up the book page shows. */
  focus: 0,
};
let sol: Solution = solve(state.problem);

const reached = (s: Stage) => STAGES.indexOf(state.stage) >= STAGES.indexOf(s);

function setProblem(p: Problem) {
  state.problem = p;
  state.stage = 'estimate';
  state.estimate = null;
  state.chars = p.terms.map(() => '');
  state.charsWrong = p.terms.map(() => false);
  state.showedChars = false;
  state.answerChar = '';
  state.answerWrong = false;
  state.showedAnswer = false;
  state.pointWrong = null;
  state.focus = 0;
  sol = solve(p);
  const u = new URL(location.href);
  u.searchParams.set('p', p.id);
  history.replaceState(null, '', u);
  render();
}

// ------------------------------------------------------------------ words

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number) => (n < 0 ? '⁻' : '') + String(Math.abs(n)).split('').map((d) => SUP[Number(d)]).join('');

/** 94 -> "9.4 × 10¹" */
function scientific(w: TermWork): string {
  const digits = String(w.look.figures).replace(/0+$/, '') || '1';
  const lead = digits.length > 1 ? `${digits[0]}.${digits.slice(1)}` : digits;
  return `${lead} × 10${sup(w.look.characteristic)}`;
}

const fig5 = (units: number) => String(units).padStart(5, '0');
const parseInt_ = (s: string) => {
  const t = s.trim().replace(/^[−–]/, '-');
  return /^-?\d+$/.test(t) ? Number(t) : null;
};

function sig(x: number, n = 6) {
  return Number(x.toPrecision(n)).toLocaleString('en-US', { maximumSignificantDigits: n });
}

// ------------------------------------------------------------------ the problem card

const choice = $('#problem-choice');
choice.replaceChildren(
  ...PROBLEMS.map((p) => {
    const b = document.createElement('button');
    b.setAttribute('role', 'radio');
    b.dataset.id = p.id;
    b.textContent = p.title;
    b.addEventListener('click', () => setProblem(p));
    return b;
  }),
);

function renderProblem() {
  const p = state.problem;
  choice.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.id === p.id)));
  $('#problem-title').textContent = p.title;
  $('#story').textContent = p.story;
  $('#formula').innerHTML = `${p.formula} = <span class="locked">${reached('done') ? `${placePoint(sol.figures, sol.total.characteristic)} ${p.unit}` : '? ' + p.unit}</span>`;
}

// ------------------------------------------------------------------ the book

const tableHost = $('#table-host');
const tableView = new TableView(tableHost, tables.log);

function renderTable() {
  const closed = !reached('lookup');
  tableHost.classList.toggle('closed', closed);
  tableHost.inert = closed;
  if (closed) return tableView.show(sol.terms[0]!.look.trace.row);
  if (reached('point')) {
    // Reading backwards: find the mantissa among the printed logs.
    const a = sol.antilog;
    const hl: TableHighlight = { row: a.row, column: a.column, cell: true };
    if (a.k > 0 && a.k < 10) hl.k = a.k;
    if (a.k === 10) {
      const next = a.row * 10 + a.column + 1;
      return tableView.show(Math.floor(next / 10), { row: Math.floor(next / 10), column: next % 10, cell: true });
    }
    return tableView.show(a.row, hl);
  }
  const tr = sol.terms[state.focus]!.look.trace;
  const hl: TableHighlight = { row: tr.row, column: tr.column, cell: true };
  if (tr.k) hl.k = tr.k;
  tableView.show(tr.row, hl);
}

// ------------------------------------------------------------------ the working

function lookupLine(w: TermWork): string {
  const tr = w.look.trace;
  const parts = tr.k ? ` + ${tr.meanDiff} (difference for ${tr.k})` : '';
  return `log ${w.term.text} = ${charHtml(w.log.characteristic)} + .${fig5(tr.tabulated)}${parts} = <mark>${barHtml(w.log)}</mark> <span class="aside">row ${100 + tr.row}, column ${tr.column}${tr.k ? `, difference column ${tr.k}` : ''}</span>`;
}

/** What the power does to the log, written the book's way. */
function scaleLine(w: TermWork): string | null {
  const { num, den } = w.term.power;
  if (num === 1 && den === 1) return null;
  const steps: string[] = [];
  const mid = fromUnits(toUnits(w.log) * num);
  if (num === -1) steps.push(`dividing subtracts: −${w.log.characteristic >= 0 ? '' : '('}${barHtml(w.log)}${w.log.characteristic >= 0 ? '' : ')'} = ${barHtml(mid)}`);
  else if (num !== 1) steps.push(`${num} × ${barHtml(w.log)} = ${barHtml(mid)}`);
  if (den > 1) {
    const root = den === 2 ? 'square root halves' : 'cube root divides by 3';
    if (w.adjust) {
      steps.push(
        `a ${root}; first make the characteristic divisible: ${barHtml(mid)} = ${charHtml(w.adjust.characteristic)} + ${w.adjust.whole}.${fig5(w.adjust.mantissa)}, so ÷ ${den} = ${barHtml(w.scaled)}`,
      );
    } else steps.push(`a ${root}: ${barHtml(mid)} ÷ ${den} = ${barHtml(w.scaled)}`);
  }
  return `${opLabel(w.term)}: ${steps.join('; ')}`;
}

function renderWorking() {
  const p = state.problem;
  const items: string[] = [];
  if (state.estimate !== null) items.push(`Estimate first: about <mark>${sig(state.estimate, 4)}</mark> ${p.unit}.`);
  if (reached('lookup')) {
    items.push(
      `How big is each number? ${sol.terms
        .map((w) => `<span class="eq">${w.term.text} = ${scientific(w)}</span> → ${charHtml(w.look.characteristic)}`)
        .join('; ')}. <span class="aside">the characteristic is the power of ten</span>`,
    );
    for (const w of sol.terms) items.push(lookupLine(w));
  }
  if (reached('combine')) {
    for (const w of sol.terms) {
      const line = scaleLine(w);
      if (line) items.push(line);
    }
    const ms = sol.terms.map((w) => `.${fig5(w.scaled.mantissa)}`).join(' + ');
    const sumText = `${Math.floor(sol.mantissaSum / UNIT)}.${fig5(sol.mantissaSum % UNIT)}`;
    items.push(
      `Mantissas: <span class="eq">${ms} = ${sumText}</span>${sol.carry ? `: keep .${fig5(sol.total.mantissa)} and <mark>carry ${sol.carry}</mark>` : ''}.`,
    );
    const cs = sol.terms.map((w) => charHtml(w.scaled.characteristic)).join(' + ');
    const done = reached('point');
    items.push(
      `Characteristics: <span class="eq">${cs}${sol.carry ? ` + ${sol.carry} carried` : ''} = ${done ? `<mark>${charHtml(sol.total.characteristic)}</mark>` : '?'}</span>${done ? `. So log answer = <mark>${barHtml(sol.total)}</mark>` : ''}`,
    );
  }
  if (reached('point')) {
    const a = sol.antilog;
    items.push(
      `Back through the table: .${fig5(sol.total.mantissa)} is .${fig5(a.tabulated)} (row ${100 + a.row}, column ${a.column}) plus ${a.remainder}${a.k > 0 && a.k < 10 ? `, nearest difference ${a.meanDiff} in column ${a.k}` : ''}: the digits are <mark>${String(sol.figures).split('').join(' ')}</mark>.`,
    );
  }
  if (reached('done')) {
    const c = sol.total.characteristic;
    items.push(
      `Characteristic ${charHtml(c)}: ${c >= 0 ? `${c + 1} figure${c ? 's' : ''} before the point` : `the first digit ${-c} place${c === -1 ? '' : 's'} after the point`}. Answer <mark>${placePoint(sol.figures, c)} ${p.unit}</mark>.`,
    );
  }
  $('#working').innerHTML = items.map((i) => `<li>${i}</li>`).join('');
}

// ------------------------------------------------------------------ the action box

function button(label: string, onClick: () => void, quiet = false) {
  const b = document.createElement('button');
  b.className = quiet ? 'btn quiet' : 'btn';
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

function go(stage: Stage) {
  state.stage = stage;
  render();
}

function renderAction() {
  const box = $('#action');
  box.replaceChildren();
  const p = state.problem;

  if (state.stage === 'estimate') {
    box.innerHTML = `<p class="prompt">Before anything else: roughly how many ${p.unit}?</p>
      <p class="hint">Round every number to one figure and do it in your head. ${p.hint}</p>
      <div class="row"><input id="est" type="text" inputmode="decimal" aria-label="Your estimate" autocomplete="off" /> <span>${p.unit}</span></div>
      <p class="feedback" id="fb" hidden></p>`;
    const input = box.querySelector<HTMLInputElement>('#est')!;
    const submit = () => {
      const v = Number(input.value.replace(/,/g, ''));
      if (!(v > 0)) {
        const fb = box.querySelector<HTMLElement>('#fb')!;
        fb.hidden = false;
        fb.textContent = 'A positive number, even a rough one.';
        return;
      }
      state.estimate = v;
      go('chars');
    };
    input.addEventListener('keydown', (ev) => ev.key === 'Enter' && submit());
    box.querySelector('.row')!.append(button('That’s my estimate', submit));
    return;
  }

  if (state.stage === 'chars') {
    box.innerHTML = `<p class="prompt">How big is each number? Give its characteristic: the power of ten when it’s written as one digit, a point, and the rest.</p>
      <p class="hint">94 is 9.4 × 10¹, so 1. 0.047 is 4.7 × 10⁻², so −2 (the book writes it <span class="bar">2</span>, “bar two”).</p>`;
    const grid = document.createElement('div');
    grid.className = 'char-grid';
    sol.terms.forEach((w, i) => {
      const row = document.createElement('label');
      row.className = 'char-row' + (state.charsWrong[i] ? ' wrong' : '');
      row.innerHTML = `<span class="num">${w.term.text}</span><input type="text" inputmode="numeric" autocomplete="off" aria-label="Characteristic of ${w.term.text}" value="${state.chars[i] ?? ''}" />`;
      if (state.charsWrong[i]) {
        const note = document.createElement('span');
        note.className = 'feedback';
        note.textContent = state.showedChars ? `${scientific(w)}, so ${w.look.characteristic}` : 'Not quite: count the places the point moves.';
        row.append(note);
      }
      const input = row.querySelector('input')!;
      input.addEventListener('input', () => (state.chars[i] = input.value));
      input.addEventListener('keydown', (ev) => ev.key === 'Enter' && check());
      grid.append(row);
    });
    box.append(grid);
    const check = () => {
      state.charsWrong = sol.terms.map((w, i) => parseInt_(state.chars[i] ?? '') !== w.look.characteristic);
      if (state.charsWrong.every((x) => !x)) go('lookup');
      else render();
    };
    const row = document.createElement('div');
    row.className = 'row';
    row.append(button('Open the book', check));
    if (state.charsWrong.some(Boolean))
      row.append(
        button('Show me', () => {
          state.showedChars = true;
          state.chars = sol.terms.map((w) => String(w.look.characteristic));
          render();
        }, true),
      );
    box.append(row);
    return;
  }

  if (state.stage === 'lookup') {
    box.innerHTML = `<p class="prompt">Now the book can help: it gives each mantissa, the digits part.</p>`;
    if (sol.terms.length > 1) {
      const chips = document.createElement('div');
      chips.className = 'row chips';
      sol.terms.forEach((w, i) => {
        const b = button(`log ${w.term.text}`, () => {
          state.focus = i;
          renderTable();
          renderAction();
        }, i !== state.focus);
        b.setAttribute('aria-pressed', String(i === state.focus));
        chips.append(b);
      });
      box.append(chips);
    }
    const row = document.createElement('div');
    row.className = 'row';
    row.append(button('Combine the logarithms', () => go('combine')));
    box.append(row);
    return;
  }

  if (state.stage === 'combine') {
    box.innerHTML = `<p class="prompt">Add the characteristics, as signed numbers, with the carry. What is the answer’s characteristic?</p>
      <p class="hint">It decides where the decimal point goes, and the table can’t tell you.</p>
      <div class="row"><input id="ac" type="text" inputmode="numeric" autocomplete="off" aria-label="The answer's characteristic" value="${state.answerChar}" /></div>
      <p class="feedback" id="fb" ${state.answerWrong ? '' : 'hidden'}>${state.showedAnswer ? `${sol.terms.map((w) => w.scaled.characteristic).join(' + ').replace(/\+ -/g, '− ')}${sol.carry ? ` + ${sol.carry}` : ''} = ${sol.total.characteristic}` : 'Not that. Bars are negatives: <span class="bar">4</span> + 3 is −1.'}</p>`;
    const input = box.querySelector<HTMLInputElement>('#ac')!;
    input.addEventListener('input', () => (state.answerChar = input.value));
    const check = () => {
      if (parseInt_(state.answerChar) === sol.total.characteristic) go('point');
      else {
        state.answerWrong = true;
        renderAction();
      }
    };
    input.addEventListener('keydown', (ev) => ev.key === 'Enter' && check());
    const row = box.querySelector('.row')!;
    row.append(button('Check', check));
    if (state.answerWrong)
      row.append(
        button('Show me', () => {
          state.showedAnswer = true;
          state.answerChar = String(sol.total.characteristic);
          renderAction();
        }, true),
      );
    return;
  }

  if (state.stage === 'point') {
    box.innerHTML = `<p class="prompt">The book gives the digits ${String(sol.figures).split('').join(' ')}. The characteristic, ${charHtml(sol.total.characteristic)}, places the point. Which is it?</p>`;
    const row = document.createElement('div');
    row.className = 'row points';
    const c = sol.total.characteristic;
    for (let k = c - 2; k <= c + 2; k++) {
      const b = button(`${placePoint(sol.figures, k)}`, () => {
        if (k === c) go('done');
        else {
          state.pointWrong = k;
          renderAction();
        }
      }, true);
      row.append(b);
    }
    box.append(row);
    if (state.pointWrong !== null) {
      const fb = document.createElement('p');
      fb.className = 'feedback';
      fb.innerHTML = `${placePoint(sol.figures, state.pointWrong)} has characteristic ${charHtml(state.pointWrong)}.`;
      box.append(fb);
    }
    return;
  }

  // Done.
  const est = judgeEstimate(state.estimate!, sol.answer);
  const good = -Math.log10(Math.abs(sol.relError) || 1e-9);
  const many = p.terms.find((t) => Math.abs(t.power.num) >= 20);
  box.innerHTML = `<p class="verdict">${placePoint(sol.figures, sol.total.characteristic)} ${p.unit}.</p>
    <p>Your estimate, ${sig(state.estimate!, 4)}: <span class="${est.ok ? 'ok' : 'warn'}">${est.text}</span></p>
    <p>A calculator says ${sig(sol.exact, 7)}. The book is ${Math.abs(sol.relError) < 5e-6 ? 'right to every figure it printed' : `out by ${(Math.abs(sol.relError) * 100).toPrecision(2)}%, about ${Math.floor(good)} good figures`}.${
      many
        ? ` Multiplying a log by ${Math.abs(many.power.num)} multiplies its rounding by ${Math.abs(many.power.num)} too, so a five-figure table gives fewer good figures here.`
        : ''
    }</p>`;
  const i = PROBLEMS.indexOf(p);
  const next = PROBLEMS[(i + 1) % PROBLEMS.length]!;
  box.append(button(`Next: ${next.title}`, () => setProblem(next)), button('Do this one again', () => setProblem(p), true));
}

// ------------------------------------------------------------------ the ruler

const rulerHost = $('#ruler');

function renderRulerPanel() {
  const w = Math.max(280, Math.floor(rulerHost.clientWidth || 600));
  const lede = $('#ruler-lede');
  const showOwn = reached('lookup');
  const showChain = reached('point');
  lede.textContent = !showOwn
    ? 'Every band is one power of ten, and the number at the top of a band is its characteristic. Your estimate goes on as soon as you make it.'
    : !showChain
      ? 'Each number sits in the band of its characteristic. How far along the band it sits is its mantissa: the part the book prints.'
      : 'Multiplying adds logarithms, so the rods go end to end. Dividing runs a rod backwards, a power stretches it, a root shrinks it. Where the last rod ends is the answer, and its band is the characteristic you worked out.';
  document.querySelector<HTMLElement>('.k-own')!.hidden = !showOwn || showChain;
  document.querySelector<HTMLElement>('.k-chain')!.hidden = !showChain;
  document.querySelector<HTMLElement>('.k-est')!.hidden = state.estimate === null;
  document.querySelector<HTMLElement>('.k-ans')!.hidden = !reached('done');
  rulerHost.innerHTML = renderRuler(w, {
    terms: sol.terms.map((t) => ({
      text: t.term.text,
      own: Math.log10(t.term.x),
      contrib: (Math.log10(t.term.x) * t.term.power.num) / t.term.power.den,
      op: opLabel(t.term),
    })),
    showOwn,
    showChain,
    answer: reached('done') ? Math.log10(sol.answer) : null,
    answerText: placePoint(sol.figures, sol.total.characteristic),
    estimate: state.estimate !== null ? Math.log10(state.estimate) : null,
  });
}

new ResizeObserver(() => renderRulerPanel()).observe(rulerHost);

// ------------------------------------------------------------------ render

function render() {
  renderProblem();
  renderTable();
  renderWorking();
  renderAction();
  renderRulerPanel();
}

setProblem(state.problem);
