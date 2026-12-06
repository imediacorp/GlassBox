# Today's Castle Table

**Live:** https://imediacorp.github.io/GlassBox/applets/float/\
**Teaching it:** [teacher guide](teachers/float.md)\
**Habit:** a computer's numbers are a printed table too. Castle's book keeps five
decimal figures; double precision keeps 53 binary figures, about sixteen decimal
ones. Every number is rounded to the nearest entry, and every result is rounded
again. Know how many figures you were given, how many each step costs, and
estimate first.

This is the bridge from the book to the machine in your pocket. It reuses the
earlier applets' ideas on purpose: the page of entries (the Microscope), the
power of ten (Characteristic First) and the V-shaped error curve (Briggs).

## The three machines

| Machine | Keeps | About | Where you meet it |
|---|---|---|---|
| Castle's book | 5 decimal figures | 5 figures | five-figure tables, and hand calculation from them |
| Single precision (float32) | 24 binary figures | 7 figures | graphics cards, games, phone sensors, much of machine learning |
| Double precision (float64) | 53 binary figures | 16 figures | spreadsheets, JavaScript, Python, most scientific software |

Switch machines at any point; every panel recomputes.

## How it works

### 1 · The page

**Estimate:** round the machine's copy of your number to 1 figure, 2, 3 and so
on. At which figure does it stop reading what you typed? (Or is it exact?)

Then the page opens:

- a number line with the stored entry, the entries either side, and where your
  number really falls between them;
- every decimal figure the machine actually holds, exactly (0.1 in double
  precision is 0.1000000000000000055511151231257827021181583404541015625);
- how far off it is, and the figure where rounding gives it away;
- the page it sits on: between 0.0625 and 0.125, double precision has
  4,503,599,627,370,496 entries, evenly spaced. At each power of two the gap
  doubles, the way Castle's steps grow at each power of ten.

Try 0.5, 0.75, 3.14159 and 94 on each machine. A binary table stores exactly only
fractions over a power of two; a decimal one stores decimals exactly, up to its
five figures.

### 2 · The drift

**Estimate:** add the number to a running total a million times, rounding every
sum, the way a spreadsheet totals a column. What does the machine show?

The column runs and the chart plots total − true total as it goes. For 0.1:

| Machine | A million 0.1s add up to |
|---|---|
| Castle's book | 10,000. It stops counting there: the gap between entries is 1, more than twice 0.1, so each addition rounds straight back. |
| Single precision | 100,958.34375 |
| Double precision | 100,000.00000133288 |

**Carry the lost change** switches on compensated (Kahan) summation: after each
addition, work out what the rounding dropped and add it into the next one. Still
rounding every step, all three machines then land on 100,000. The chart draws the
plain run faintly behind the corrected one, with a legend.

### 3 · The slope

**Estimate:** the slope of the log curve at 2 is (log(2 + h) − log 2) ÷ h as h
gets small. Which step h gives the most figures on this machine? (10⁻¹ to 10⁻¹⁵.)

The book opens at row 200: log 2.01 − log 2.00 = .30320 − .30103, over 0.01,
gives 0.217. Castle's difference columns are this very slope.

Slide the step from 10⁰ down to 10⁻¹⁶ and watch the figures right climb, then
fall: a big step bends with the curve, and a small one subtracts two numbers that
agree in nearly every figure. **Show the whole curve** draws the V. Hover for the
error split into the straight-line part and the rounding part, as in the Briggs
applet.

| Machine | Best step | Figures right |
|---|---|---|
| Castle's book | 10⁻² | 2 of ~5 |
| Single precision | about 6×10⁻⁴ | 3 of ~7 |
| Double precision | 10⁻⁸ | 7 of ~16 |

The best step is near the square root of the machine's rounding, and it costs a
little over half the figures.

### Summary

At the end, a table puts the three machines side by side for your number: where
its copy goes wrong, what a million of them add up to, the best slope step and
the figures it gives.

## Controls

| Control | Effect |
|---|---|
| Machine | Castle's book, single precision, double precision |
| Number | Any positive decimal, up to 15 figures each side of the point. Changing it keeps your place, so you can explore. |
| Carry the lost change | Compensated summation in the drift |
| Step h | 10⁰ to 10⁻¹⁶, four steps to a decade |
| Start again with another number | Back to the first estimate |

## URL parameters

`?x=0.1&m=single`

| Parameter | Meaning |
|---|---|
| `x` | The number, a positive decimal such as `0.1`, `94` or `3.14159` (no exponents). Default `0.1`. |
| `m` | `book`, `single` or `double`. Default `double`. |

## Settings in the code

| Setting | Where | Value |
|---|---|---|
| `MACHINES` | `src/applets/float/model.ts` | names, figures, where you meet them, and each machine's rounding |
| `BOOK_FIGURES` | `model.ts` | 5 |
| `DECIMAL` | `model.ts` | the pattern for `x` |
| `DRIFT_COUNT` | `model.ts` | 1,000,000 additions, sampled at 400 points |
| `SLOPE_X` | `model.ts` | 2 (the slope of log10 there is 0.2171472…) |
| `H_EXPONENTS` | `model.ts` | 10⁰ to 10⁻¹⁶, four to a decade |
| Chart ranges | `src/applets/float/chart.ts` | slope error 10⁰ to 10⁻¹² |
| Default number and machine | `state` in `src/applets/float/main.ts` | `0.1`, `double` |

## Model notes and limits

- Exact decimals come from the double's bits: a double is m × 2ᵉ, and
  2⁻ᵏ = 5ᵏ ÷ 10ᵏ, so every figure can be written out with big integers.
- Single precision is simulated with `Math.fround`. A number typed in goes to the
  nearest double first, then the nearest single. In very rare cases that differs
  from rounding straight to single.
- Castle's book is simulated as a decimal machine that rounds every result to five
  significant figures, half away from zero. Its stored values are worked out
  exactly in decimal; inside the million-step drift, totals are held as doubles
  rounded to five figures, which is exact enough for the comparison.
- Logs on the binary machines are the platform's `Math.log10` rounded to that
  machine, which is close to, but not guaranteed to be, correctly rounded.
- "First wrong figure" means the first figure at which the stored value, rounded,
  stops matching what you typed. 3.14158999999999988… still reads 3.14159 to
  sixteen figures.

## Files

| File | What it is |
|---|---|
| `applets/float/index.html` | The page |
| `src/applets/float/main.ts` | Stages, URL, number line, readouts, wiring |
| `src/applets/float/model.ts` | Machines, exact decimals, storing, pages, drift, slope |
| `src/applets/float/chart.ts` | The drift and slope charts |
| `src/applets/float/model.test.ts` | Tests |
