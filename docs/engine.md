# The table engine

`src/engine/` rebuilds Castle-style five-figure tables from scratch and records
every step of a look-up, so an applet can show the learner exactly what the book
asks them to do and how far that is from the truth.

## How a table is laid out

Each printed row covers one stretch of the argument, ten columns step through it,
and a block of mean differences on the right adds one more figure by simple
proportion. Arguments are counted in whole sub-steps `n` from the start of the
table:

```
row    = floor(n / (columns × subdivisions))
column = floor(n / subdivisions) % columns
k      = n % subdivisions        (the mean-difference column to use)
```

Values are integers in units of the last printed figure (`scale` = 10⁵ for five
figures).

## The shared tables

```ts
import { tables } from './engine/tables';
tables.log; tables.sin; tables.cos; tables.tan; // built on first use, then cached
```

| Table | Rows | Argument `n` | Differences |
|---|---|---|---|
| `log` | 900 (100 to 999) | five figures − 10000 (log 2.3456 is n = 13456) | one block per row |
| `sin`, `cos` | 0° to 90° | minutes of arc | one block per row |
| `tan` | 0° to 90° | minutes of arc | proportional parts of the actual step; omitted from the page past the high seventies |

## API

| Export | File | What it does |
|---|---|---|
| `buildTable(spec)` | `table.ts` | Build a `PrintedTable` from a `TableSpec` (the function, scale, row and column labels, formatting, and the difference rule `'row'` or `'local'`) |
| `lookup(table, n)` | `table.ts` | Forward look-up. Returns a `LookupTrace`: row, column, k, the printed cell, the difference added, the book's answer, the exact value, and the error in units. |
| `inverseLookup(table, target)` | `table.ts` | Find the argument for a value. Returns an `InverseTrace` with the cell just short of the target, the remainder, the best-matching difference, the book's `n` and the exact `n`; or `null` if out of range. |
| `roundUnits(x)` | `table.ts` | Round half away from zero, guarded against float noise |
| `significantFigures(x)` | `tables.ts` | Five significant figures of x and its characteristic |
| `logLookup(x)` | `tables.ts` | Log of any positive number: figures, characteristic, trace and value |
| `angleToN`, `formatAngle`, `formatAngleFine`, `formatDecimal` | `tables.ts` | Converting and printing arguments and values |

A `PrintedTable` has `spec`, `rowCount`, `maxN`, `row(i)` (cells, mean
differences, and the row's worst interpolation error), `cell(i)` for a flat cell
index, and `partsFor(i)` for the differences the book would add after reading
cell i.

## The book page view

`src/ui/tableView.ts`:

```ts
const view = new TableView(hostElement, tables.tan, { rowsShown: 7 });
view.show(row, { row, column, cell: true, k, hideParts: true });
```

`TableHighlight` shades the row and column being read, rings the cell and the
difference column, can lightly ring a second cell (`also`), and can blur the
differences (`hideParts`) while it's the learner's turn.

## Accuracy

- Logs, sines and cosines with row mean differences are good to within 1–2 in the
  last figure everywhere.
- Tangents need proportional parts of the actual step: a row average is off by 5
  units at 45° and 18 at 60°. Past the high seventies even that fails, and the
  page omits the differences, as printed tables do.

`src/engine/table.test.ts` checks these limits, and spot-checks entries against values
printed in five-figure books.
