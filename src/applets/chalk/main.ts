/**
 * Chalk, String & Stake.
 *
 * The learner lays out a half court the way a crew does: one stake at a time,
 * each found with a tape along a line or two tapes crossing. Holding the stake
 * on the tape marks is their job; the stake then goes in a little off, by the
 * crew's slip. The diagonal check catches a corner that isn't square, and the
 * audit compares the finished court with the blueprint.
 *
 * ?seed=123 replays the same luck at the stakes; ?crew=careful|steady|playground.
 */
import '../../styles/workbook.css';
import '../../styles/chart.css';
import './chalk.css';
import { LOUPE_FT, makeView, renderCourt, renderLoupe, toCourt, toScreen, type Scene, type TapeDraw, type View } from './court';
import {
  COURT,
  CREWS,
  STEPS,
  TRIANGLES,
  add,
  alongDirection,
  audit,
  cornerFromDiagonals,
  dist,
  fmt,
  fmtAngle,
  fmtIn,
  intended,
  mul,
  onAlong,
  rng,
  sidelineSwing,
  slipped,
  type PointId,
  type Points,
  type Step,
  type Vec,
} from './model';

const $ = <T extends Element = HTMLElement>(sel: string) => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};

type Placing = Extract<Step, { kind: 'along' | 'cross' }>;
type CrewId = (typeof CREWS)[number]['id'];

const EIGHTH = 1 / 96;
/** Error arrows in the audit are drawn this many times life size. */
const MAG = 20;
const SQUARE = 1 / 24; // diagonals within ½″
const CLOSE = 1 / 12; // within 1″

// ------------------------------------------------------------------ state

const q = new URLSearchParams(location.search);
const startCrew = CREWS.find((c) => c.id === q.get('crew'))?.id ?? 'steady';
const startSeed = Number(q.get('seed'));

const state = {
  seed: Number.isInteger(startSeed) && startSeed > 0 ? startSeed : 1 + Math.floor(Math.random() * 99999),
  crew: startCrew as CrewId,
  ix: 0,
  k: null as number | null,
  pts: { A: { x: 0, y: 0 } } as Points,
  held: null as Vec | null,
  log: [] as { key: string; html: string }[],
  swing: { circle: 0, arc: 0 },
  last: '',
  /** Suggest this triangle on the next lap. */
  suggest: null as number | null,
};

let slipRand = rng(state.seed);
let offsetRand = rng(state.seed * 7 + 1);

const crew = () => CREWS.find((c) => c.id === state.crew)!;
const step = () => STEPS[state.ix]!;
const placing = (): Placing | null => {
  const s = step();
  return s.kind === 'along' || s.kind === 'cross' ? s : null;
};
const k = () => state.k ?? 1;

function writeUrl() {
  const u = new URL(location.href);
  u.searchParams.set('seed', String(state.seed));
  u.searchParams.set('crew', state.crew);
  history.replaceState(null, '', u);
}

// ------------------------------------------------------------------ the stake being placed

function constrain(p: Vec): Vec {
  const s = placing();
  if (s?.kind === 'along') return onAlong(s, state.pts, p) ?? p;
  return p;
}

/** The tapes for the current step: where they run from and the reading wanted. */
function tapesFor(s: Placing): TapeDraw[] {
  if (s.kind === 'along') return [{ from: state.pts[s.from]!, fromId: s.from, target: s.length(k()) }];
  return s.tapes.map((t) => ({ from: state.pts[t.from]!, fromId: t.from, target: t.length(k()) }));
}

/** Each new stake starts in the crew's hands a foot or so from the marks. */
function enterStep() {
  const s = placing();
  state.held = null;
  if (!s) return;
  const p = intended(s, state.pts, k());
  if (!p) return;
  const r = 0.7 + offsetRand() * 0.9;
  if (s.kind === 'along') {
    const dir = alongDirection(s, state.pts)!;
    state.held = add(p, mul(dir, offsetRand() < 0.5 ? -r : r));
  } else {
    const a = offsetRand() * 2 * Math.PI;
    state.held = add(p, { x: r * Math.cos(a), y: r * Math.sin(a) });
  }
}

function drive() {
  const s = placing();
  if (!s || !state.held) return;
  const want = intended(s, state.pts, k())!;
  const heldOff = dist(state.held, want);
  const actual = slipped(state.held, crew().slip, slipRand);
  const slip = dist(actual, state.held);
  state.pts[s.id] = actual;
  const tapes = tapesFor(s)
    .map((t) => `${fmt(t.target)} from ${t.fromId}`)
    .join(', ');
  const where = s.kind === 'along' && s.toward === 'fence' ? ' along the fence' : '';
  const held = heldOff < EIGHTH / 2 ? 'held on the marks' : `held ${fmtIn(heldOff)} off the marks`;
  const went = slip < EIGHTH / 2 ? 'went in true' : `went in ${fmtIn(slip)} from where it was held`;
  log(s.id, `<b>${s.id}</b> <span class="eq">${tapes}</span>${where}. <span class="aside">${held}; ${went}</span>`);
  const wentYou = slip < EIGHTH / 2 ? 'went in right where you held it' : `went in ${fmtIn(slip)} from where you held it`;
  state.last = `Stake ${s.id} ${wentYou}${heldOff >= EIGHTH / 2 ? `, and you held it ${fmtIn(heldOff)} off the marks` : ''}.`;
  next();
}

function log(key: string, html: string) {
  state.log = state.log.filter((e) => e.key !== key);
  state.log.push({ key, html });
}

function next() {
  state.ix = Math.min(STEPS.length - 1, state.ix + 1);
  enterStep();
  render();
  if (step().kind === 'audit') $('#audit').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function redoRightAngle() {
  for (const id of ['P', 'Q', 'C', 'D'] as PointId[]) delete state.pts[id];
  state.log = state.log.filter((e) => !['P', 'Q', 'C', 'D', 'triangle', 'diagonals'].includes(e.key));
  state.ix = STEPS.findIndex((s) => s.kind === 'triangle');
  state.last = 'Pulled the stakes at P, Q, C and D. Corner B and the baseline stay.';
  state.suggest = TRIANGLES.find((t) => t.k > k())?.k ?? null;
  enterStep();
  render();
}

function startOver(suggest: number | null) {
  state.seed = 1 + Math.floor(Math.random() * 99999);
  slipRand = rng(state.seed);
  offsetRand = rng(state.seed * 7 + 1);
  state.ix = 0;
  state.k = null;
  state.pts = { A: { x: 0, y: 0 } };
  state.log = [];
  state.swing = { circle: 0, arc: 0 };
  state.last = '';
  state.suggest = suggest;
  writeUrl();
  enterStep();
  render();
  $('.yard').scrollIntoView({ block: 'start', behavior: 'smooth' });
}

function swing(id: 'circle' | 'arc') {
  const t0 = performance.now();
  const ms = 1400;
  const tick = (t: number) => {
    const p = Math.min(1, (t - t0) / ms);
    state.swing[id] = 1 - (1 - p) ** 2;
    drawCourt();
    if (p < 1) requestAnimationFrame(tick);
    else {
      const s = step() as Extract<Step, { kind: 'swing' }>;
      log(id, `<b>${id === 'circle' ? 'Free-throw circle' : '3-point arc'}</b> swung on a <span class="eq">${fmt(s.radius)}</span> cord from ${s.center}.`);
      state.last = '';
      next();
    }
  };
  requestAnimationFrame(tick);
}

// ------------------------------------------------------------------ the step card

const el = {
  count: $('#step-count'),
  title: $('#step-title'),
  how: $('#step-how'),
  last: $('#last'),
  readouts: $('#readouts'),
  body: $('#step-body'),
  actions: $('#step-actions'),
  lens: $('#lens-col'),
  loupe: $('#loupe'),
  nudge: $('#nudge'),
  court: $('#court'),
};

function button(label: string, onClick: () => void, quiet = false): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = quiet ? 'btn quiet' : 'btn';
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

function renderStep() {
  const s = step();
  el.count.textContent = `Step ${state.ix + 1} of ${STEPS.length}`;
  el.last.hidden = !state.last;
  el.last.textContent = state.last;
  el.body.replaceChildren();
  el.actions.replaceChildren();
  el.readouts.replaceChildren();
  el.lens.hidden = !placing();

  if (s.kind === 'along' || s.kind === 'cross') {
    el.title.textContent = s.title;
    el.how.textContent = s.how;
    el.actions.append(
      button('Pull the tapes to the marks', () => {
        state.held = intended(s, state.pts, k());
        drawLive();
      }, true),
      button('Drive the stake', drive),
    );
    renderNudge(s);
    drawLive();
    return;
  }

  if (s.kind === 'triangle') {
    el.title.textContent = 'Choose a triangle';
    el.how.textContent =
      'The right angle at corner A comes from a triangle with sides in the ratio 3 : 4 : 5. Any size works on paper. In the yard, the short leg is the lever the sideline turns on, so a slip at its end matters more when the leg is short.';
    const box = document.createElement('div');
    box.className = 'tri-choices';
    for (const t of TRIANGLES) {
      const sw = sidelineSwing(t.k, crew().slip);
      const b = document.createElement('button');
      b.className = 'tri' + (state.suggest === t.k ? ' suggested' : '');
      b.innerHTML = `<b>${t.label}</b><span>A ${crew().label} slip at its corner can swing the sideline ${sw.minutes.toFixed(0)}′ off square: up to <strong>${fmtIn(sw.farEnd)}</strong> at half court.</span>`;
      b.addEventListener('click', () => {
        state.k = t.k;
        log('triangle', `Triangle: <b>${t.label}</b>. <span class="aside">legs ${3 * t.k}′ and ${4 * t.k}′, hypotenuse ${5 * t.k}′</span>`);
        state.last = '';
        next();
      });
      box.append(b);
    }
    el.body.append(box);
    return;
  }

  if (s.kind === 'diagonals') {
    const { A, B, C, D } = state.pts as Required<Points>;
    // The crew reads each diagonal off the tape, to the nearest eighth.
    const ad = Math.round(dist(A, D) * 96) / 96;
    const bc = Math.round(dist(B, C) * 96) / 96;
    const diff = Math.abs(ad - bc);
    const corner = cornerFromDiagonals(ad, bc);
    el.title.textContent = 'Check the diagonals';
    el.how.textContent =
      'Opposite sides are equal, so the four corners make a parallelogram. It is a rectangle only if the two diagonals are equal too. Run a tape corner to corner, both ways.';
    const p = document.createElement('div');
    p.className = 'diag';
    const wider = corner > 0 ? 'wider' : 'narrower';
    const verdict =
      diff <= SQUARE
        ? `Equal to within ½″. The corners are square.`
        : diff <= CLOSE
          ? `Within an inch. Corner A is about ${Math.abs(corner).toFixed(0)}′ ${wider} than square: most crews would carry on.`
          : `Out by ${fmtIn(diff)}. That means corner A is about <b>${Math.abs(corner).toFixed(0)}′ ${wider} than square</b>.`;
    p.innerHTML = `<p class="eq">AD = ${fmt(ad)} &nbsp; BC = ${fmt(bc)} &nbsp; difference ${fmtIn(diff)}</p><p>${verdict}</p><p class="small">For a ${COURT.width}′ by ${COURT.length}′ court, the corner is off by about (difference × diagonal) ÷ (2 × ${COURT.width} × ${COURT.length}) radians.</p>`;
    el.body.append(p);
    log('diagonals', `Diagonals <span class="eq">AD ${fmt(ad)}, BC ${fmt(bc)}</span>: ${diff <= SQUARE ? 'square' : `out by ${fmtIn(diff)}`}. <span class="aside">corner A about ${Math.abs(corner).toFixed(0)}′ ${wider} than square</span>`);
    if (diff > CLOSE) {
      el.actions.append(button('Re-do the right angle', redoRightAngle), button('Carry on anyway', () => { state.last = ''; next(); }, true));
    } else {
      el.actions.append(button('Carry on', () => { state.last = ''; next(); }), button('Re-do the right angle', redoRightAngle, true));
    }
    return;
  }

  if (s.kind === 'swing') {
    el.title.textContent = s.title;
    el.how.textContent = s.how;
    el.actions.append(button('Swing the cord', () => {
      el.actions.querySelectorAll('button').forEach((b) => (b.disabled = true));
      swing(s.id);
    }));
    return;
  }

  // The audit.
  el.title.textContent = 'Audit the court';
  el.how.textContent = `The blueprint is laid over your chalk in blue. Each orange arrow shows where a stake went wrong, drawn ${MAG} times life size.`;
  const a = audit(state.pts, k());
  el.body.innerHTML = `<p class="verdict-night">${verdictFor(a.worst.off)}</p>`;
  const bigger = TRIANGLES.find((t) => t.k > k());
  if (bigger) el.actions.append(button(`Try a ${bigger.label} triangle`, () => startOver(bigger.k)));
  el.actions.append(button('Start over', () => startOver(null), !!bigger));
}

function verdictFor(worst: number): string {
  if (worst <= 1 / 24) return 'Every mark within ½″. Lay the paint.';
  if (worst <= 2 / 12) return `Worst mark ${fmtIn(worst)} out. Good enough for a playground.`;
  return `Worst mark ${fmtIn(worst)} out. Check your corners before you paint.`;
}

function renderNudge(s: Placing) {
  const dirs: [string, string, Vec][] =
    s.kind === 'along'
      ? [
          ['−⅛″', 'Shorter by an eighth', { x: -1, y: 0 }],
          ['+⅛″', 'Longer by an eighth', { x: 1, y: 0 }],
        ]
      : [
          ['←', 'Left an eighth', { x: -1, y: 0 }],
          ['↑', 'Up an eighth', { x: 0, y: 1 }],
          ['↓', 'Down an eighth', { x: 0, y: -1 }],
          ['→', 'Right an eighth', { x: 1, y: 0 }],
        ];
  el.nudge.replaceChildren(
    ...dirs.map(([label, aria, d]) => {
      const b = document.createElement('button');
      b.className = 'nudge-btn';
      b.textContent = label;
      b.setAttribute('aria-label', aria);
      b.addEventListener('click', () => nudge(d, EIGHTH));
      return b;
    }),
  );
}

function nudge(d: Vec, by: number) {
  const s = placing();
  if (!s || !state.held) return;
  if (s.kind === 'along') {
    const dir = alongDirection(s, state.pts)!;
    const sign = d.x + d.y > 0 ? 1 : -1;
    state.held = constrain(add(state.held, mul(dir, sign * by)));
  } else {
    state.held = add(state.held, mul(d, by));
  }
  drawLive();
}

/** Readouts, loupe and court: the parts that change while a stake is moved. */
function drawLive() {
  const s = placing();
  if (s && state.held) {
    const tapes = tapesFor(s);
    el.readouts.replaceChildren(
      ...tapes.map((t) => {
        const len = dist(t.from, state.held!);
        const off = Math.round((len - t.target) * 96) / 96;
        const li = document.createElement('li');
        li.className = off === 0 ? 'ok' : '';
        const state_ = off === 0 ? 'on the mark' : `${fmtIn(Math.abs(off))} ${off > 0 ? 'long' : 'short'}`;
        li.innerHTML = `<span class="from">Tape from ${t.fromId}</span><span class="read">${fmt(len)}</span><span class="want">wants ${fmt(t.target)}</span><span class="off">${state_}</span>`;
        return li;
      }),
    );
    el.loupe.innerHTML = renderLoupe(loupeSize(), state.held, tapes);
  }
  drawCourt();
}

function loupeSize() {
  return Math.min(200, Math.max(150, el.loupe.clientWidth || 180));
}

// ------------------------------------------------------------------ the court

let view: View = makeView(600);

function scene(): Scene {
  const s = step();
  const sc: Scene = {
    pts: state.pts,
    swing: state.swing,
    triangle: !!state.pts.Q && !state.pts.D,
  };
  const p = placing();
  if (p && state.held) {
    sc.active = {
      id: p.id,
      held: state.held,
      tapes: tapesFor(p),
      near: intended(p, state.pts, k()),
    };
    if (p.kind === 'along') sc.active.sight = { from: state.pts[p.from]!, dir: alongDirection(p, state.pts)! };
  }
  if (s.kind === 'audit') sc.audit = { k: k(), mag: MAG, ids: audit(state.pts, k()).points.map((e) => e.id) };
  return sc;
}

function drawCourt() {
  el.court.innerHTML = renderCourt(view, scene());
  el.court.classList.toggle('placing', !!placing());
}

new ResizeObserver(() => {
  const w = Math.floor(el.court.clientWidth);
  if (w > 0 && w !== view.w) {
    view = makeView(w);
    drawCourt();
  }
}).observe(el.court);

// Dragging on the court: grab the stake, or tap somewhere to carry it there.
let drag: { offset: Vec; scale: 'court' | 'loupe'; last: Vec } | null = null;

function courtPoint(ev: PointerEvent): Vec {
  const r = el.court.getBoundingClientRect();
  return toCourt(view, ev.clientX - r.left, ev.clientY - r.top);
}

el.court.addEventListener('pointerdown', (ev) => {
  if (!placing() || !state.held) return;
  const p = courtPoint(ev);
  const pin = toScreen(view, state.held);
  const at = toScreen(view, p);
  const near = Math.hypot(pin.x - at.x, pin.y - at.y) < 28;
  drag = { offset: near ? { x: state.held.x - p.x, y: state.held.y - p.y } : { x: 0, y: 0 }, scale: 'court', last: p };
  if (!near) {
    state.held = constrain(p);
    drawLive();
  }
  el.court.setPointerCapture(ev.pointerId);
  ev.preventDefault();
});

el.court.addEventListener('pointermove', (ev) => {
  if (!drag || drag.scale !== 'court') return;
  state.held = constrain(add(courtPoint(ev), drag.offset));
  drawLive();
});

// Dragging in the loupe moves the stake at the loupe's scale, for fine work.
el.loupe.addEventListener('pointerdown', (ev) => {
  if (!placing()) return;
  drag = { offset: { x: 0, y: 0 }, scale: 'loupe', last: { x: ev.clientX, y: ev.clientY } };
  el.loupe.setPointerCapture(ev.pointerId);
  ev.preventDefault();
});

el.loupe.addEventListener('pointermove', (ev) => {
  if (!drag || drag.scale !== 'loupe' || !state.held) return;
  const s = loupeSize() / LOUPE_FT;
  const dx = (ev.clientX - drag.last.x) / s;
  const dy = -(ev.clientY - drag.last.y) / s;
  drag.last = { x: ev.clientX, y: ev.clientY };
  state.held = constrain(add(state.held, { x: dx, y: dy }));
  drawLive();
});

for (const host of [el.court, el.loupe]) {
  const end = () => (drag = null);
  host.addEventListener('pointerup', end);
  host.addEventListener('pointercancel', end);
  host.addEventListener('keydown', (ev) => {
    const d = { ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: 1 }, ArrowDown: { x: 0, y: -1 } }[ev.key];
    if (!d || !placing()) return;
    ev.preventDefault();
    nudge(d, ev.shiftKey ? 1 / 12 : EIGHTH);
  });
}

// ------------------------------------------------------------------ the notebook

function renderCrew() {
  const box = $('#crew');
  box.replaceChildren(
    ...CREWS.map((c) => {
      const b = document.createElement('button');
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(c.id === state.crew));
      b.textContent = c.name;
      b.addEventListener('click', () => {
        state.crew = c.id;
        writeUrl();
        render();
      });
      return b;
    }),
  );
  $('#crew-note').textContent = `A stake goes in up to ${crew().label} from where it was held.`;
}

function renderPlan() {
  const rows: [string, string][] = [
    ['Baseline', fmt(COURT.width)],
    ['Sideline, to half court', fmt(COURT.length)],
    ['Lane width', fmt(COURT.lane)],
    ['Free-throw line, from the baseline', fmt(COURT.freeThrow)],
    ['Basket centre, from the baseline', fmt(COURT.basket)],
    ['Free-throw circle, radius', fmt(COURT.circle)],
    ['3-point arc, radius from the basket', fmt(COURT.three)],
  ];
  $('#plan').innerHTML =
    rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('') +
    `<p class="plan-note">Common US high-school markings. A different league only changes these numbers, not the method.</p>`;
}

function renderLog() {
  $('#working').innerHTML = state.log.map((e) => `<li>${e.html}</li>`).join('');
}

function renderAudit() {
  const box = $('#audit');
  const on = step().kind === 'audit';
  box.hidden = !on;
  document.querySelectorAll<HTMLElement>('.audit-key').forEach((li) => (li.hidden = !on));
  $('#mag').textContent = String(MAG);
  if (!on) return;
  const a = audit(state.pts, k());
  const rows = a.points
    .map(
      (e) =>
        `<tr${e === a.worst ? ' class="worst"' : ''}><td>${e.name}</td><td>${fmtIn(e.dx, true)}</td><td>${fmtIn(e.dy, true)}</td><td>${fmtIn(e.off)}</td></tr>`,
    )
    .join('');
  const check = (name: string, got: string, want: string) => `<tr class="check"><td>${name}</td><td colspan="2">${got}</td><td>${want}</td></tr>`;
  $('#audit-table').innerHTML = `
    <thead><tr><th>Mark</th><th>Along</th><th>Out</th><th>Off by</th></tr></thead>
    <tbody>${rows}</tbody>
    <thead><tr><th>Check</th><th colspan="2">Yours</th><th>Blueprint</th></tr></thead>
    <tbody>
      ${check('Corner A', fmtAngle(a.cornerA), fmtAngle(90))}
      ${check('Diagonals AD, BC', `${fmt(a.diagonalAD)}, ${fmt(a.diagonalBC)}`, fmt(Math.hypot(COURT.width, COURT.length)))}
      ${check('Lane at the free-throw line', fmt(a.laneAtLine), fmt(COURT.lane))}
      ${check('Basket in from the baseline', fmt(a.basketIn), fmt(COURT.basket))}
    </tbody>`;
  $('#verdict').textContent = verdictFor(a.worst.off);

  const lean = COURT.length * Math.tan(((a.cornerA - 90) * Math.PI) / 180);
  const tri = TRIANGLES.find((t) => t.k === k())!;
  const mine = sidelineSwing(k(), crew().slip);
  const big = sidelineSwing(5, crew().slip);
  const lesson =
    `Corner A came out ${fmtAngle(a.cornerA)}, so the sideline leans ${fmtIn(Math.abs(lean))} by half court, and everything measured from it leans too. ` +
    (k() < 5
      ? `With a ${tri.label} triangle, a ${crew().label} slip at Q can lean it up to ${fmtIn(mine.farEnd)}; with a 15-20-25 ft triangle, only ${fmtIn(big.farEnd)}. The bigger triangle is the same tapes and the same crew, just a longer lever.`
      : `A 15-20-25 ft triangle holds a ${crew().label} slip to ${fmtIn(big.farEnd)} at half court. What's left is the slip at each stake, which no triangle can fix.`);
  $('#lesson').textContent = lesson;
}

function render() {
  renderCrew();
  renderStep();
  renderLog();
  renderAudit();
  drawCourt();
}

renderPlan();
writeUrl();
enterStep();
render();
