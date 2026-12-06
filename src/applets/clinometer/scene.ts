/**
 * Side view of the hoop, the plumb line and the observer, drawn in feet.
 * The same drawing serves the full scene and the zoomed eyepiece.
 */
import { feetInches } from '../../ui/format';
import { rad } from './model';

export interface View {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface SceneState {
  baseline: number;
  eye: number;
  /** Actual height of the rim's front edge. */
  rim: number;
  /** Sight-line angle in minutes, or null when the instrument isn't set. */
  sight: number | null;
  /** Tape measure run up the plumb line to this height, or null. */
  tape: number | null;
}

/** The front edge of the rim sits on the plumb line at x = 0. */
const RIM_BACK = -1.5;
const BOARD = { x0: -1.65, x1: -1.5, below: 1, above: 2.5 };
const POLE_X = -3.2;
/** The full scene keeps a strip this many pixels tall below the ground for the tape and its labels. */
const GROUND_PX = 56;

export class Scene {
  /** Pixels per foot. */
  k = 1;
  private width: number;

  constructor(
    readonly svg: SVGSVGElement,
    private view: View,
    width: number,
    private readonly kind: 'full' | 'eyepiece',
  ) {
    this.width = width;
    this.setView(view, width);
  }

  /**
   * Show `view` across `width` drawing units. Pass the element's rendered width
   * so labels and strokes come out at their true pixel sizes on any screen.
   */
  setView(view: View, width = this.width) {
    this.view = view;
    this.width = width;
    this.k = width / (view.xMax - view.xMin);
    // Text has a fixed pixel size, so the full scene's ground strip is measured in pixels, not feet.
    const height = this.kind === 'full' ? view.yMax * this.k + GROUND_PX : (view.yMax - view.yMin) * this.k;
    this.svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  }

  private px = (x: number) => (x - this.view.xMin) * this.k;
  private py = (y: number) => (this.view.yMax - y) * this.k;

  /** Client coordinates to feet. */
  toWorld(clientX: number, clientY: number): { x: number; y: number } {
    const m = this.svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    return { x: p.x / this.k + this.view.xMin, y: this.view.yMax - p.y / this.k };
  }

  render(s: SceneState): void {
    const { px, py } = this;
    const v = this.view;
    const full = this.kind === 'full';
    const parts: string[] = [];
    const line = (x1: number, y1: number, x2: number, y2: number, attrs: string) =>
      parts.push(`<line x1="${px(x1)}" y1="${py(y1)}" x2="${px(x2)}" y2="${py(y2)}" ${attrs}/>`);
    const rect = (x0: number, y0: number, x1: number, y1: number, attrs: string) =>
      parts.push(
        `<rect x="${px(x0)}" y="${py(y1)}" width="${(x1 - x0) * this.k}" height="${(y1 - y0) * this.k}" ${attrs}/>`,
      );

    // Ground.
    const g = py(0);
    if (full) parts.push(`<rect x="0" y="${g}" width="${this.width}" height="${GROUND_PX}" fill="#22252b"/>`);
    else if (v.yMin < 0) rect(v.xMin, v.yMin, v.xMax, 0, 'fill="#22252b"');
    line(v.xMin, 0, v.xMax, 0, 'stroke="var(--chalk-soft)" stroke-width="1.5"');

    // Chalk marks along the ground every foot, numbered every five: a tape laid flat.
    if (full) {
      // Number every 5 ft, or every 10 ft when 5 ft is less than ~28 px wide.
      const every = 5 * this.k >= 28 ? 5 : 10;
      for (let x = 0; x <= Math.floor(v.xMax); x++) {
        const big = x % every === 0;
        const X = px(x);
        parts.push(
          `<line x1="${X}" y1="${g}" x2="${X}" y2="${g + (big ? 8 : 4)}" stroke="var(--chalk-soft)" stroke-width="1" opacity="${big ? 0.9 : 0.45}"/>`,
        );
        // Skip a number that would be cut off by the right edge.
        if (big && x > 0 && X < this.width - 10) {
          parts.push(`<text x="${X}" y="${g + 21}" text-anchor="middle" class="scene-tick">${x}</text>`);
        }
      }
    }

    // Pole, arm and backboard follow the rim.
    const r = s.rim;
    rect(POLE_X - 0.18, 0, POLE_X + 0.18, r + 1.6, 'fill="#4c5058"');
    rect(POLE_X, r + 0.75, BOARD.x0, r + 1.05, 'fill="#4c5058"');
    rect(BOARD.x0, r - BOARD.below, BOARD.x1, r + BOARD.above, 'fill="var(--chalk)" opacity="0.92"');
    rect(BOARD.x0 - 0.02, r - 0.02, BOARD.x1 + 0.02, r + 1.0, 'fill="none" stroke="var(--rim)" stroke-width="1.5"');

    // Net: a few chalky strands hanging from the rim.
    const netDepth = 1.4;
    for (let i = 0; i <= 4; i++) {
      const x = RIM_BACK + (i / 4) * -RIM_BACK;
      const xb = RIM_BACK + 0.3 + (i / 4) * (-RIM_BACK - 0.6);
      line(x, r, xb, r - netDepth, 'stroke="var(--chalk-soft)" stroke-width="1" opacity="0.6"');
    }
    line(RIM_BACK + 0.3, r - netDepth, -0.3, r - netDepth, 'stroke="var(--chalk-soft)" stroke-width="1" opacity="0.6"');

    // The rim itself: its front edge is the point being measured.
    line(RIM_BACK, r, 0, r, `stroke="var(--rim)" stroke-width="${full ? 4 : 7}" stroke-linecap="round"`);

    // Plumb line from the rim's front edge to the ground, where the baseline starts.
    line(0, r, 0, 0.35, 'stroke="var(--chalk)" stroke-width="1" stroke-dasharray="4 4" opacity="0.75"');
    parts.push(
      `<path d="M ${px(-0.14)} ${py(0.35)} L ${px(0.14)} ${py(0.35)} L ${px(0)} ${py(0.05)} Z" fill="var(--chalk)"/>`,
    );

    // Tape measure, revealed at the end.
    if (s.tape !== null && s.tape > 0) {
      rect(0.12, 0, 0.42, s.tape, 'fill="#e9c349" opacity="0.95"');
      for (let f = 1; f <= Math.floor(s.tape); f++) line(0.12, f, 0.42, f, 'stroke="#3a2c06" stroke-width="1"');
      if (full) {
        parts.push(
          `<text x="${px(0.6)}" y="${py(s.tape) + 4}" class="scene-tape">${feetInches(s.tape)}</text>`,
        );
      }
    }

    // Sight line from the instrument, out past the hoop.
    const B = s.baseline;
    const e = s.eye;
    if (s.sight !== null) {
      const t = Math.tan(rad(s.sight));
      const xEnd = v.xMin - 1;
      const yEnd = e + (B - xEnd) * t;
      line(B, e, xEnd, yEnd, `stroke="var(--lens)" stroke-width="${full ? 2 : 1.5}" opacity="0.95"`);
      if (full) line(B, e, xEnd, yEnd, 'stroke="var(--lens)" stroke-width="8" opacity="0.12"');
    }

    if (full) {
      this.drawObserver(parts, line, B, e, s.sight);
      // Baseline dimension, in the strip under the ground.
      const yd = g + 32;
      const x0 = px(0);
      const x1 = px(B);
      parts.push(
        `<g stroke="var(--chalk-soft)" stroke-width="1"><line x1="${x0}" y1="${yd}" x2="${x1}" y2="${yd}"/>` +
          `<line x1="${x0}" y1="${yd - 4}" x2="${x0}" y2="${yd + 4}"/><line x1="${x1}" y1="${yd - 4}" x2="${x1}" y2="${yd + 4}"/></g>`,
        `<text x="${(x0 + x1) / 2}" y="${yd + 16}" text-anchor="middle" class="scene-label">baseline ${trimFeet(B)} ft</text>`,
      );
      // Handle for dragging the observer along the ground.
      parts.push(
        `<circle cx="${px(B)}" cy="${py(0)}" r="8" class="scene-handle" data-handle="observer"/>`,
      );
    }

    this.svg.innerHTML = parts.join('');
  }

  private drawObserver(
    parts: string[],
    line: (x1: number, y1: number, x2: number, y2: number, attrs: string) => void,
    B: number,
    e: number,
    sight: number | null,
  ) {
    const { px, py } = this;
    const ink = 'stroke="var(--chalk)" stroke-width="2" stroke-linecap="round" fill="none"';
    if (e < 0.5) {
      // A stake with the clinometer resting on top, sighting from the ground.
      line(B, 0, B, e + 0.02, ink);
    } else {
      const hx = B + 0.35;
      const hip = e * 0.47;
      parts.push(`<circle cx="${px(hx)}" cy="${py(e + 0.05)}" r="${0.33 * this.k}" ${ink}/>`);
      line(hx, e - 0.3, hx, hip, ink);
      line(hx, hip, B, 0, ink);
      line(hx, hip, B + 0.8, 0, ink);
      line(hx, e - 0.6, B + 0.05, e - 0.05, ink);
    }
    // The instrument: a quarter-circle protractor with a sighting edge.
    const a = sight === null ? 0 : rad(sight);
    const len = 0.9;
    const cx = B;
    const cy = e;
    const tipX = cx - Math.cos(a) * len;
    const tipY = cy + Math.sin(a) * len;
    line(cx, cy, tipX, tipY, 'stroke="var(--lens)" stroke-width="4" stroke-linecap="round"');
    const R = 0.45 * this.k;
    // Arc below the sighting edge, with a plumb bob hanging straight down.
    const x1 = px(cx) - Math.cos(a) * R;
    const y1 = py(cy) + Math.sin(a) * R * -1;
    const x2 = px(cx) + Math.sin(a) * R;
    const y2 = py(cy) + Math.cos(a) * R;
    parts.push(
      `<path d="M ${px(cx)} ${py(cy)} L ${x1} ${y1} A ${R} ${R} 0 0 0 ${x2} ${y2} Z" fill="var(--lens)" opacity="0.25" stroke="var(--lens)" stroke-width="1"/>`,
    );
    parts.push(
      `<line x1="${px(cx)}" y1="${py(cy)}" x2="${px(cx)}" y2="${py(cy) + R * 0.95}" stroke="var(--chalk)" stroke-width="1"/>`,
    );
  }
}

function trimFeet(x: number): string {
  return Number.isInteger(x) ? String(x) : x.toFixed(1);
}
