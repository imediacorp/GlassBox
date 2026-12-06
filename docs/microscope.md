# The Mean Difference Microscope

**Live:** https://imediacorp.github.io/GlassBox/applets/microscope/\
**Teaching it:** [teacher guide](teachers/microscope.md)\
**Habit:** the book prints only every so often and asks you to draw a straight
line between entries. Zoom in until the curve really is straight, and see where
that stops being true.

## How it works

1. **Pick a table** (natural sines, logarithms, natural tangents) and an argument,
   by typing it, sliding along the table, or choosing a preset.
2. The book page shows the printed entries either side.
3. **Interpolate first.** With practice mode on, you give the in-between value
   before the book shows its mean differences.
4. **The microscope** zooms from the whole table to a single step. At one step,
   the curve and the book's straight line are hard to tell apart.
5. **The gap plot** shows how far the straight line misses the true value, in
   units of the fifth figure.
6. **Where straight lines fail** plots the worst miss for every row of the
   table. Click a row to jump there.

## Controls

| Control | Effect |
|---|---|
| Table choice | Natural sines, Logarithms, Natural tangents |
| Argument fields | Degrees and minutes (sin, tan) or a number from 1 to 9.9999 (log) |
| Slider | Move along the whole table |
| Presets | Five worked look-ups (below) |
| Interpolate it myself… | Practice mode, on by default. Off: the book shows its differences straight away. |
| Zoom buttons and slider | Whole table, one row, one step, or anything between |
| Compare a single row-average block… | Adds what one block of mean differences per row would give. Most telling for tangents. |

### Presets

| Preset | Why it's there |
|---|---|
| sin 32° 27′ | Half-way between two entries |
| log 2.3456 | A fifth figure from the mean differences |
| log π | log 3.1416 |
| tan 26° 34′ | The hoop, from the clinometer |
| tan 84° 3′ | Where straight lines start to fail |

## URL parameters

`?t=tan&n=5043&z=0.5`

| Parameter | Meaning |
|---|---|
| `t` | `sin`, `log` or `tan` |
| `n` | The argument as an index into the table. Sines and tangents: minutes of arc from 0° (so 84° 3′ is 84 × 60 + 3 = 5043). Logs: the five figures minus 10000 (log 2.3456 is 13456). |
| `z` | Zoom, 0 (whole table) to 1 (one step) |

If `t` is given without a valid `n`, the first preset for that table is used. The
URL updates as you move, so copy it from the address bar.

## Settings in the code

| Setting | Where |
|---|---|
| `PRESETS` | `src/applets/microscope/model.ts` |
| `TABLE_CHOICES` | `src/applets/microscope/model.ts` |
| Plot colours and margins | top of `src/applets/microscope/plots.ts` |
| Starting zoom (0.2) and practice mode | `state` in `src/applets/microscope/main.ts` |

## Files

| File | What it is |
|---|---|
| `applets/microscope/index.html` | The page |
| `src/applets/microscope/main.ts` | State, URL, wiring |
| `src/applets/microscope/model.ts` | Steps, sag, row-average errors, argument parsing |
| `src/applets/microscope/plots.ts` | The curve, gap and failure plots |
| `src/applets/microscope/model.test.ts` | Tests |
