/**
 * A window onto a printed table, styled like a page of the book, with
 * red-pencil highlights that walk the learner through a look-up.
 */
import type { PrintedTable } from '../engine/table';

export interface TableHighlight {
  /** Shade the row being read. */
  row?: number;
  /** Shade the column being read (0..columns-1). */
  column?: number;
  /** Ring the cell where row and column meet. */
  cell?: boolean;
  /** Ring this difference column (1..subdivisions-1). */
  k?: number;
  /** Lightly ring a second cell, e.g. the next entry, to show both ends of a step. */
  also?: { row: number; column: number };
  /** Blur the difference columns: it's the learner's turn to interpolate. */
  hideParts?: boolean;
}

export class TableView {
  private readonly el: HTMLElement;
  private readonly rowsShown: number;

  constructor(
    host: HTMLElement,
    private readonly table: PrintedTable,
    opts: { rowsShown?: number } = {},
  ) {
    this.rowsShown = opts.rowsShown ?? 7;
    this.el = document.createElement('figure');
    this.el.className = 'book-page';
    host.replaceChildren(this.el);
  }

  /** Show the rows around `centerRow`, marked up with `hl`. */
  show(centerRow: number, hl: TableHighlight = {}): void {
    const { spec } = this.table;
    const C = spec.columns;
    const S = spec.subdivisions;
    const half = Math.floor(this.rowsShown / 2);
    const first = Math.max(0, Math.min(spec.rowCount - this.rowsShown, centerRow - half));
    const last = Math.min(spec.rowCount - 1, first + this.rowsShown - 1);
    const local = spec.differences === 'local';
    const partsColumn = hl.column ?? 0;
    const falling = this.table.cell(C * spec.rowCount - 1) < this.table.cell(0);

    const partsTitle = local ? 'Proportional parts' : 'Mean differences';
    const caption = local
      ? `of the step after ${spec.columnLabel(partsColumn)} in each row`
      : falling
        ? 'subtract'
        : 'add';

    let html = `<figcaption><span>${spec.title}</span><small>Computed afresh, laid out like the book</small></figcaption>`;
    html += '<div class="book-scroll"><table class="book-table"><thead>';
    html += `<tr class="group"><th></th><th colspan="${C}"></th><th class="md-first" colspan="${S - 1}">${partsTitle}<br>${caption}</th></tr><tr><th scope="col"></th>`;
    for (let c = 0; c < C; c++) {
      html += `<th scope="col"${hl.column === c ? ' class="hl-col"' : ''}>${spec.columnLabel(c)}</th>`;
    }
    for (let k = 1; k < S; k++) {
      html += `<th scope="col" class="${k === 1 ? 'md-first ' : ''}${hl.k === k ? 'hl-col' : ''}">${spec.meanDiffLabel(k)}</th>`;
    }
    html += '</tr></thead><tbody>';

    for (let r = first; r <= last; r++) {
      const row = this.table.row(r);
      const isRow = hl.row === r;
      html += `<tr><th scope="row"${isRow ? ' class="hl-row"' : ''}>${row.label}</th>`;
      const rowWhole = spec.splitValue(row.cells[0]!).whole;
      row.cells.forEach((units, c) => {
        const { whole, figures } = spec.splitValue(units);
        const showWhole = whole !== '' && (c === 0 || whole !== rowWhole);
        const isAlso = hl.also?.row === r && hl.also.column === c;
        const cls = [
          isRow && 'hl-row',
          hl.column === c && 'hl-col',
          isRow && hl.column === c && hl.cell && 'hl-cell',
          isAlso && 'hl-also',
        ]
          .filter(Boolean)
          .join(' ');
        html += `<td${cls ? ` class="${cls}"` : ''}>${showWhole ? `<span class="whole">${whole}·</span>` : ''}${figures}</td>`;
      });
      const parts = this.table.partsFor(r * C + partsColumn);
      // Where interpolation breaks down the book prints no differences; neither do we.
      const unreliable = row.maxInterpolationError > 3;
      parts.forEach((p, i) => {
        const k = i + 1;
        const cls = [
          'md',
          k === 1 && 'md-first',
          hl.hideParts && 'md-hidden',
          isRow && 'hl-row',
          !hl.hideParts && hl.k === k && 'hl-col',
          !hl.hideParts && isRow && hl.k === k && 'hl-md',
        ]
          .filter(Boolean)
          .join(' ');
        let text = unreliable || !Number.isFinite(p) ? '·' : String(Math.abs(p));
        // Hidden means hidden: a same-width placeholder, so the blur gives nothing away.
        if (hl.hideParts && text !== '·') text = '0'.repeat(text.length);
        html += `<td class="${cls}">${text}</td>`;
      });
      html += '</tr>';
    }
    html += '</tbody></table></div>';
    const lastShown = this.table.row(last);
    if (lastShown.maxInterpolationError > 3) {
      html += `<p class="book-note">Differences omitted where the curve bends too sharply for straight-line interpolation (off by up to ${lastShown.maxInterpolationError} in the last figure).</p>`;
    }
    this.el.innerHTML = html;
  }
}
