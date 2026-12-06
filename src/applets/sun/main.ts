/**
 * Sun & Shadow.
 *
 * First the book: at noon the sun stands |latitude − declination| from
 * overhead, so the noon shadow is stake × tan of that. Estimate it, then look
 * it up. Then the yard: mark the shadow tip in the morning, swing a string
 * circle through the mark, and mark it again when the tip comes back out to the
 * string in the afternoon. The marks run west to east; halfway between them and
 * back to the stake is north. Last, turn the court and count the minutes of
 * glare.
 *
 * ?lat=40&day=172 sets the place and date, so a video can link to a scene.
 */
import '../../styles/workbook.css';
import '../../styles/chart.css';
import './sun.css';
import { lookup } from '../../engine/table';
import { formatAngle, formatDecimal, tables } from '../../engine/tables';
import { TableView } from '../../ui/tableView';
import { feetInches, inches } from '../../ui/format';
import { GlareChart } from './chart';
import {
  GLARE_CONE,
  SIGHT_ELEVATION,
  STAKE,
  clock,
  crossingTime,
  dateOf,
  dayPath,
  daylight,
  declination,
  degMin,
  foundNorth,
  glareCurves,
  glareFor,
  latitude,
  len,
  markTip,
  noonShadow,
  offNorth,
  penumbra,
  shadowTip,
  sunAt,
  type Vec,
} from './model';
import { renderCloseup, renderMap, renderYard as drawYard, type Mark } from './scene';

const $ = <T extends Element = HTMLElement>(sel: string) => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`missing ${sel}`);
  return el;
};

const DEG = 180 / Math.PI;
const FIVE = 1e5;
const COURT_LENGTH = 94;

const STAGES = ['estimate', 'book', 'morning', 'afternoon', 'north', 'court'] as const;
type Stage = (typeof STAGES)[number];

// ------------------------------------------------------------------ state

const q = new URLSearchParams(location.search);
const intParam = (name: string, lo: number, hi: number, dflt: number) => {
  const v = Number(q.get(name));
  return q.has(name) && Number.isInteger(v) && v >= lo && v <= hi ? v : dflt;
};

const fenceSign = Math.random() < 0.5 ? -1 : 1;
const state = {
  lat: intParam('lat', -60, 60, 40),
  day: intParam('day', 1, 365, 110),
  hour: 9,
  stage: 'estimate' as Stage,
  estimate: null as number | null,
  /** The street grid is never quite true: the fence runs this many degrees off north. */
  fence: fenceSign * (8 + Math.round(Math.random() * 22)),
  m1: null as { p: Vec; t: number; tip: Vec } | null,
  m2: null as { p: Vec; t: number; tip: Vec } | null,
  bearing: 0,
};
state.bearing = ((state.fence % 180) + 180) % 180;

const reached = (s: Stage) => STAGES.indexOf(state.stage) >= STAGES.indexOf(s);

function writeUrl() {
  const u = new URL(location.href);
  u.searchParams.set('lat', String(state.lat));
  u.searchParams.set('day', String(state.day));
  history.replaceState(null, '', u);
}

// ------------------------------------------------------------------ derived

function noonPlan() {
  const dec = declination(state.day) * DEG;
  const { zenith } = noonShadow(state.lat, state.day);
  const n = Math.round(zenith * 60);
  const tr = lookup(tables.tan, n);
  const bookTan = tr.result / FIVE;
  return { dec, zenith, n, tr, bookTan, shadow: STAKE * bookTan };
}

function timeRange(): { min: number; max: number } {
  const dl = daylight(state.lat, state.day) ?? { rise: 6, set: 18 };
  let min = Math.ceil((dl.rise + 0.25) * 60) / 60;
  let max = Math.floor((dl.set - 0.25) * 60) / 60;
  if (state.stage === 'morning') max = 11.75;
  if (state.stage === 'afternoon') min = 12.25;
  return { min, max };
}

const tipNow = () => shadowTip(state.lat, state.day, state.hour);

function northResult() {
  const { m1, m2 } = state;
  if (!m1 || !m2) return null;
  const found = foundNorth(m1.p, m2.p);
  const tipAt = (t: number) => shadowTip(state.lat, state.day, t)!;
  // Take the errors apart. The method's own: perfect marks at the perfect moment.
  const tSharp = crossingTime(state.lat, state.day, len(m1.tip));
  const drift = tSharp ? foundNorth(m1.tip, tipAt(tSharp)) : 0;
  // Your timing: against the string you actually swung, through your morning mark.
  const tString = crossingTime(state.lat, state.day, len(m1.p));
  const timing = tString ? foundNorth(m1.p, m2.tip) - foundNorth(m1.p, tipAt(tString)) : 0;
  // Whatever is left came from marking blurred tips.
  return { found, drift, timing, blur: found - drift - timing };
}

// ------------------------------------------------------------------ controls

const ui = {
  lat: $<HTMLInputElement>('#lat'),
  latOut: $<HTMLOutputElement>('#lat-out'),
  day: $<HTMLInputElement>('#day'),
  dayOut: $<HTMLOutputElement>('#day-out'),
  time: $<HTMLInputElement>('#time'),
  timeOut: $<HTMLOutputElement>('#time-out'),
  yard: $('#yard'),
  closeup: $('#closeup'),
  readouts: $('#readouts'),
  yardActions: $('#yard-actions'),
  yardLede: $('#yard-lede'),
  working: $('#working'),
  action: $('#action'),
  court: $('#court'),
  map: $('#map'),
  bearing: $<HTMLInputElement>('#bearing'),
  bearingOut: $<HTMLOutputElement>('#bearing-out'),
  courtButtons: $('#court-buttons'),
  courtReadouts: $('#court-readouts'),
};

$('#sight-el').textContent = String(SIGHT_ELEVATION);
$('#cone').textContent = String(GLARE_CONE);

const PRESETS: [string, number][] = [
  ['20 Mar', 79],
  ['21 Jun', 172],
  ['22 Sep', 265],
  ['21 Dec', 355],
];
$('#presets').replaceChildren(
  ...PRESETS.map(([label, day]) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.addEventListener('click', () => setPlace(state.lat, day));
    return b;
  }),
);

ui.lat.addEventListener('input', () => setPlace(Number(ui.lat.value), state.day));
ui.day.addEventListener('input', () => setPlace(state.lat, Number(ui.day.value)));
ui.time.addEventListener('input', () => setHour(Number(ui.time.value)));
document.querySelectorAll<HTMLButtonElement>('.time-nudge button').forEach((b) =>
  b.addEventListener('click', () => setHour(state.hour + Number(b.dataset.dt) / 60)),
);
ui.bearing.addEventListener('input', () => setBearing(Number(ui.bearing.value)));

/** A new place or date starts the day over: yesterday's marks are no use today. */
function setPlace(lat: number, day: number) {
  state.lat = lat;
  state.day = day;
  state.estimate = null;
  state.stage = 'estimate';
  state.m1 = null;
  state.m2 = null;
  state.hour = 9;
  glare = null;
  writeUrl();
  render();
}

function setHour(h: number) {
  const { min, max } = timeRange();
  state.hour = Math.min(max, Math.max(min, h));
  renderYard();
}

function setBearing(b: number) {
  state.bearing = ((b % 180) + 180) % 180;
  renderCourt();
}

// ------------------------------------------------------------------ the book

const tableHost = $('#table-host');
const tableView = new TableView(tableHost, tables.tan);

function renderTable() {
  const p = noonPlan();
  const closed = state.stage === 'estimate';
  tableHost.classList.toggle('closed', closed);
  tableHost.inert = closed;
  if (closed) return tableView.show(p.tr.row);
  tableView.show(p.tr.row, { row: p.tr.row, column: p.tr.column, cell: true, ...(p.tr.k ? { k: p.tr.k } : {}) });
}

// ------------------------------------------------------------------ the working

/** A signed angle, bracketed when negative so a subtraction stays readable. */
function signedDeg(x: number) {
  return x < 0 ? `(−${degMin(x)})` : degMin(x);
}

function renderWorking() {
  const p = noonPlan();
  const items: string[] = [];
  items.push(
    `Latitude <span class="eq">φ = ${latitude(state.lat)}</span>. The almanac puts the sun's declination on ${dateOf(state.day)} at <span class="eq">δ = ${degMin(p.dec)} ${p.dec >= 0 ? 'N' : 'S'}</span>. <span class="aside">the latitude where the sun is straight overhead at noon today</span>`,
  );
  items.push(
    `At noon the sun stands <span class="eq">|φ − δ| = |${signedDeg(state.lat)} − ${signedDeg(p.dec)}| = <mark>${degMin(p.zenith)}</mark></span> from overhead.`,
  );
  items.push(
    `The stake is ${STAKE} ft, so the noon shadow is <span class="eq">${STAKE} × tan ${degMin(p.zenith)}</span>. <span class="aside">${p.zenith < 45 ? 'Under 45°, the shadow is shorter than the stake.' : 'Over 45°, the shadow is longer than the stake.'}</span>`,
  );
  if (reached('book')) {
    const tr = p.tr;
    const parts = tr.k ? ` + ${tr.meanDiff} for ${tr.k}′ = ${formatDecimal(tr.result)}` : '';
    items.push(
      `Book, row ${tr.row}°, column ${(tr.column * 6)}′: <span class="eq">tan ${formatAngle(tr.cellN)} = ${formatDecimal(tr.tabulated)}${parts}</span>.`,
    );
    const est = state.estimate;
    const ratio = est !== null ? est / p.shadow : null;
    const aside =
      ratio === null
        ? ''
        : `<span class="aside">you estimated ${est} ft: ${Math.abs(ratio - 1) <= 0.2 ? 'good number sense' : ratio > 1 ? `${ratio.toFixed(1)} times too long` : `${(1 / ratio).toFixed(1)} times too short`}</span>`;
    items.push(
      `Noon shadow <span class="eq">= ${STAKE} × ${p.bookTan.toFixed(5)} = <mark>${p.shadow.toFixed(2)} ft</mark> ≈ ${feetInches(p.shadow)}</span>. ${aside}`,
    );
  }
  if (state.m1) {
    const r = len(state.m1.p);
    items.push(
      `Marked the shadow tip at <span class="eq">${clock(state.m1.t)}</span>, ${feetInches(r)} from the stake, and swung the string through it. <span class="aside">the tip was a ${inches(penumbra(len(state.m1.tip)))} blur, so the mark is only as good as that</span>`,
    );
  }
  if (state.m2) {
    const off = len(state.m2.tip) - len(state.m1!.p);
    const where = Math.abs(off) < 1 / 192 ? 'right on the string' : `${inches(off)} ${off > 0 ? 'outside' : 'inside'} the string`;
    items.push(`Marked it again at <span class="eq">${clock(state.m2.t)}</span>, as it came back to the string. <span class="aside">the tip was ${where}</span>`);
    items.push(
      `The two marks are the same distance from the stake, on either side of noon, so they mirror each other across the north–south line. Join them (that's west to east), find halfway, and run a string from the stake through it: <mark>north</mark>.`,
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

function renderAction() {
  const box = ui.action;
  box.replaceChildren();
  const p = noonPlan();

  if (state.stage === 'estimate') {
    box.innerHTML = `<p class="prompt">Before the book opens: how long will the stake's shadow be at noon?</p>
      <p class="hint">tan 45° is 1. Smaller angles, shorter shadows: about 0.27 at 15°, 0.58 at 30°. Larger ones grow fast: 1.7 at 60°.</p>
      <div class="row"><input id="est" type="number" min="0" step="0.1" inputmode="decimal" aria-label="Your estimate in feet" /> <span>ft</span></div>
      <p class="feedback" id="est-fb" hidden></p>`;
    const row = box.querySelector('.row')!;
    const input = box.querySelector<HTMLInputElement>('#est')!;
    const go = () => {
      const v = Number(input.value);
      if (!input.value || !(v >= 0)) {
        const fb = box.querySelector<HTMLElement>('#est-fb')!;
        fb.hidden = false;
        fb.textContent = 'Put a number down first, even a rough one.';
        return;
      }
      state.estimate = v;
      state.stage = 'book';
      render();
    };
    input.addEventListener('keydown', (ev) => ev.key === 'Enter' && go());
    row.append(button('Open the book', go));
    return;
  }

  if (state.stage === 'book') {
    box.innerHTML = `<p>The noon shadow will be <b>${feetInches(p.shadow)}</b>. Slide the yard's clock to noon whenever you like and check it against the book.</p>
      <p class="prompt">Now find north. Go out in the morning with the stake and a string.</p>`;
    box.append(
      button('Go outside', () => {
        state.stage = 'morning';
        state.hour = Math.max(timeRange().min, 9);
        render();
        $('.yard').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }),
    );
    return;
  }

  if (state.stage === 'morning' || state.stage === 'afternoon') {
    box.innerHTML = `<p class="prompt">${state.stage === 'morning' ? 'Out in the yard: pick a morning time and mark the shadow tip.' : 'Wait for the afternoon, until the shadow tip comes back out to the string.'}</p>`;
    return;
  }

  const res = northResult()!;
  const err = res.found;
  const atFar = Math.abs(COURT_LENGTH * Math.tan(err / DEG));
  box.innerHTML = `<p class="verdict">Your north is ${offNorth(err)}.</p>
    <p>Lay a ${COURT_LENGTH} ft court on it and the far end is ${inches(atFar)} off true. The fence, which everyone calls north, is ${offNorth(state.fence)}.</p>
    <table class="budget">
      <thead><tr><th>Where the error came from</th><th>Arc-minutes</th></tr></thead>
      <tbody>
        <tr><td>The sun moving north or south during the day</td><td>${arcmin(res.drift)}</td></tr>
        <tr><td>Your afternoon timing</td><td>${arcmin(res.timing)}</td></tr>
        <tr><td>Marking two blurred tips</td><td>${arcmin(res.blur)}</td></tr>
        <tr class="total"><td>Total</td><td>${arcmin(err)}</td></tr>
      </tbody>
    </table>
    <p class="hint">${driftNote(res.drift)}</p>`;
  if (state.stage === 'north') {
    box.append(
      button('Turn the court', () => {
        state.stage = 'court';
        setBearing(((res.found % 180) + 180) % 180);
        render();
        ui.court.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }),
    );
  }
  box.append(button('Try another morning', retry, true));
}

function arcmin(deg: number) {
  const m = deg * 60;
  const r = Math.round(m * 10) / 10;
  return r === 0 ? '0' : `${r > 0 ? '+' : '−'}${Math.abs(r).toFixed(1)}′`;
}

function driftNote(drift: number) {
  const d = Math.abs(drift * 60);
  if (d < 0.5) return "Near a solstice the sun's declination hardly changes in a day, so the method itself is almost perfect.";
  return `The method assumes the sun's path is the same before and after noon. Near the equinoxes it moves about 0.4° a day north or south, enough to tip the line by ${d.toFixed(0)}′. Marks closer to noon shrink it, but the tip moves slower there, so the blur and timing count for more.`;
}

function retry() {
  state.m1 = null;
  state.m2 = null;
  state.stage = 'morning';
  state.hour = Math.max(timeRange().min, 9);
  render();
  $('.yard').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ------------------------------------------------------------------ the yard

function viewRadius(): number {
  const noon = noonShadow(state.lat, state.day).length;
  if (state.m1) return Math.min(60, Math.max(3, len(state.m1.p) * 1.3));
  const tip = tipNow();
  const now = tip ? len(tip) * 1.15 : 0;
  const at9 = len(shadowTip(state.lat, state.day, Math.max(9, timeRange().min)) ?? { x: 0, y: 0 }) * 1.15;
  return Math.min(60, Math.max(3, noon * 1.6, state.stage === 'morning' ? now : at9));
}

function marks(): Mark[] {
  const out: Mark[] = [];
  if (state.m1) out.push({ p: state.m1.p, label: clock(state.m1.t) });
  if (state.m2) out.push({ p: state.m2.p, label: clock(state.m2.t) });
  return out;
}

function renderYard() {
  const { min, max } = timeRange();
  state.hour = Math.min(max, Math.max(min, state.hour));
  ui.time.min = String(min);
  ui.time.max = String(max);
  ui.time.value = String(state.hour);
  ui.timeOut.textContent = clock(state.hour);

  const sun = sunAt(state.lat, state.day, state.hour);
  const tip = tipNow();
  const w = Math.max(280, Math.floor(ui.yard.clientWidth || 600));
  const h = Math.round(Math.min(560, Math.max(300, w * 0.72)));
  const trail: Vec[] = [];
  const rise = (daylight(state.lat, state.day)?.rise ?? 6) + 0.25;
  for (let t = Math.ceil(rise * 4) / 4; t <= state.hour + 1e-9; t += 0.25) {
    const p = shadowTip(state.lat, state.day, t);
    if (p) trail.push(p);
  }
  const res = state.m2 ? northResult() : null;
  ui.yard.innerHTML = drawYard({
    w,
    h,
    R: viewRadius(),
    fence: state.fence,
    sun,
    tip,
    trail,
    marks: marks(),
    circle: state.m1 ? len(state.m1.p) : null,
    north: res ? { m1: state.m1!.p, m2: state.m2!.p, bearing: res.found } : null,
    truth: reached('north'),
  });
  document.querySelectorAll<HTMLElement>('.found-key').forEach((li) => (li.hidden = !reached('north')));

  // The close-up, while there's a tip to mark.
  const marking = state.stage === 'morning' || state.stage === 'afternoon';
  ui.closeup.hidden = !marking || !tip;
  if (marking && tip) {
    const size = Math.min(150, Math.max(110, Math.round(w * 0.22)));
    ui.closeup.style.width = ui.closeup.style.height = `${size}px`;
    ui.closeup.innerHTML = renderCloseup(size, tip, state.m1 ? len(state.m1.p) : null, marks(), state.fence);
  }

  // Readouts.
  const rows: [string, string, string?][] = [['Sun', `${Math.max(0, sun.altitude).toFixed(1)}° up`]];
  if (tip && reached('book')) rows.push(['Shadow', feetInches(len(tip))]);
  if (tip && reached('book')) rows.push(['Blur at the tip', inches(penumbra(len(tip)))]);
  if (tip && state.stage === 'afternoon' && state.m1) {
    const off = len(tip) - len(state.m1.p);
    const on = Math.abs(off) < 1 / 192;
    rows.push(['Tip vs string', on ? 'on the string' : `${inches(off)} ${off > 0 ? 'outside' : 'inside'}`, on ? 'ok' : '']);
  }
  ui.readouts.innerHTML = rows
    .map(([a, b, cls]) => `<li class="${cls ?? ''}"><span class="from">${a}</span><span class="read">${b}</span></li>`)
    .join('');

  renderYardActions();
}

function renderYardActions() {
  const box = ui.yardActions;
  box.replaceChildren();
  const tip = tipNow();
  if (state.stage === 'estimate' || state.stage === 'book') {
    ui.yardLede.textContent = 'Slide the clock and watch the shadow swing. The dots trace where its tip has been today.';
    return;
  }
  if (state.stage === 'morning') {
    ui.yardLede.textContent =
      'Pick a morning time. An earlier mark makes a bigger circle and a faster-moving tip, which is easier to judge in the afternoon.';
    const b = button('Mark the shadow tip', () => {
      if (!tip) return;
      state.m1 = { p: markTip(tip, Math.random), t: state.hour, tip };
      state.stage = 'afternoon';
      const tc = crossingTime(state.lat, state.day, len(state.m1.p));
      state.hour = Math.max(12.5, tc ? Math.floor((tc - 0.75) * 4) / 4 : 13);
      render();
    });
    b.disabled = !tip;
    box.append(b);
    return;
  }
  if (state.stage === 'afternoon') {
    ui.yardLede.textContent =
      'The string circle runs through your morning mark. After noon the shadow lengthens again: step the clock until the tip just touches the string.';
    box.append(
      button('Mark the shadow tip', () => {
        if (!tip) return;
        state.m2 = { p: markTip(tip, Math.random), t: state.hour, tip };
        state.stage = 'north';
        render();
      }),
      button(
        'Skip to the crossing',
        () => {
          const tc = crossingTime(state.lat, state.day, len(state.m1!.p));
          if (tc) setHour(Math.round(tc * 240) / 240);
        },
        true,
      ),
    );
    return;
  }
  ui.yardLede.textContent = `Blue: the line your marks make, and north as you found it. Orange, dashed: true north.`;
}

// ------------------------------------------------------------------ the court

let glare: { today: number[]; year: number[] } | null = null;
const chart = new GlareChart($('#glare-chart'), $('#glare-table'), (b) => {
  setBearing(b);
  ui.bearing.value = String(Math.round(state.bearing));
});

function yearAverage(bearing: number) {
  let sum = 0;
  const days = Array.from({ length: 52 }, (_, i) => 4 + i * 7);
  for (const d of days) sum += glareFor(dayPath(state.lat, d), bearing).either;
  return sum / days.length;
}

function renderCourt() {
  const on = reached('court');
  ui.court.hidden = !on;
  if (!on) return;
  glare ??= glareCurves(state.lat, state.day);
  const b = state.bearing;
  ui.bearing.value = String(Math.round(b));
  ui.bearingOut.textContent = b < 0.5 || b > 179.5 ? 'north–south' : `${Math.round(Math.min(b, 180 - b))}° ${b < 90 ? 'east' : 'west'} of north–south`;

  const today = glareFor(dayPath(state.lat, state.day), b);
  const yr = yearAverage(b);
  const best = glare.year.indexOf(Math.min(...glare.year)) * 2;
  const res = northResult();
  const hours: { hour: number; sun: ReturnType<typeof sunAt> }[] = [];
  for (let h = 0; h <= 24; h++) {
    const s = sunAt(state.lat, state.day, h);
    if (s.altitude > 0) hours.push({ hour: h, sun: s });
  }
  const size = Math.min(340, Math.max(240, ui.map.clientWidth || 300));
  ui.map.innerHTML = renderMap({ size, bearing: b, hours, ahead: today.ahead, behind: today.behind, found: res?.found ?? null, fence: state.fence });

  const endName = (bearing: number) => {
    const n = ((bearing % 360) + 360) % 360;
    return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(n / 45) % 8];
  };
  ui.courtReadouts.innerHTML = [
    ['Glare today', `${Math.round(today.either)} min`],
    [`  shooting ${endName(b)}`, `${Math.round(today.ahead)} min`],
    [`  shooting ${endName(b + 180)}`, `${Math.round(today.behind)} min`],
    ['Year average', `${Math.round(yr)} min/day`],
    ['Best for the year', best === 0 ? 'north–south' : `${best}°`],
  ]
    .map(([a, v]) => `<li><span class="from">${a}</span><span class="read">${v}</span></li>`)
    .join('');

  ui.courtButtons.replaceChildren(
    button('On my north line', () => setBearing(((res!.found % 180) + 180) % 180), false),
    button('Along the fence', () => setBearing(state.fence), true),
    button('East–west', () => setBearing(90), true),
  );
  chart.set(glare, b);
}

// ------------------------------------------------------------------ render

function render() {
  ui.lat.value = String(state.lat);
  ui.latOut.textContent = latitude(state.lat);
  ui.day.value = String(state.day);
  ui.dayOut.textContent = dateOf(state.day);
  renderTable();
  renderWorking();
  renderAction();
  renderYard();
  renderCourt();
}

new ResizeObserver(() => renderYard()).observe(ui.yard);

writeUrl();
render();
