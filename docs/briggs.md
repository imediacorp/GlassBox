# Build Your Own Castle Table

**Live:** https://imediacorp.github.io/GlassBox/applets/briggs/\
**Teaching it:** [teacher guide](teachers/briggs.md)\
**Habit:** somebody worked out every number in the book. In the 1610s Henry Briggs
did it with square roots. Find out why he kept about thirty figures in every root.

## The method

Take the square root of x, then the root of that, and so on. After n roots you
have x^(1/2ⁿ), creeping down toward 1. Do the same to 10. Close to 1 everything
behaves like a straight line, so:

    log x ≈ (x^(1/2ⁿ) − 1) / (10^(1/2ⁿ) − 1)

Too few roots and the straight line hasn't taken over. Too many, and each root
written to a fixed number of figures loses a digit's worth of the excess, until
rounding eats the answer.

## How it works

1. **Estimate** log x before anything else.
2. **Roots:** take square roots one or five at a time and watch the estimate's
   digits settle, then rot. The settled digits are highlighted.
3. **Check:** write down your five figures; the book opens to compare.
4. **Row:** build the whole printed row (x.xx0 to x.xx9) with your settings and
   compare it with Castle's.

## Controls

| Control | Range | Default | Effect |
|---|---|---|---|
| Number | 1 to 9.999, up to four figures | 2 | The x whose log you build |
| Figures kept in every root | 6–30 | 10 | Precision of every root written down |
| Take a square root / Take five / Undo one | 0–60 roots | | Step the machine |

## The chart: how far off, after each root

The error of the estimate on a log scale (10⁰ to 10⁻¹⁴), against the number of
roots taken. Below the dashed line (5×10⁻⁶) five figures are right. Hover to see
the error split into two parts:

- **straight-line step:** what the method costs even with 60-figure roots;
- **rounding the roots:** what writing each root to your chosen figures costs.

Once 10's root rounds to exactly 1 there is nothing left to divide by, and the
estimate stops. The table view lists every root.

## URL parameters

`?x=3.142&d=12`

| Parameter | Meaning |
|---|---|
| `x` | 1 to 9.999 with at most three decimals (matches `^[1-9](\.\d{1,3})?$`) |
| `d` | Figures kept, integer 6–30 |

## Settings in the code

| Setting | Where | Value |
|---|---|---|
| `MAX_N` | `src/applets/briggs/main.ts` | 60 roots |
| `VALID` | `src/applets/briggs/main.ts` | the `x` pattern above |
| Digits range | `main.ts` and the `#digits` slider in `applets/briggs/index.html` | 6–30 |
| `EXACT_DIGITS` | `src/applets/briggs/model.ts` | 60, for the error split |
| `SAFE`, `Y_LO`, `Y_HI` | `src/applets/briggs/chart.ts` | 5×10⁻⁶, 10⁻¹⁴, 10⁰ |

## Model notes

- All arithmetic is exact decimal: `BigInt`s scaled by 10^(digits − 1), with
  square roots rounded to nearest. Nothing goes through floating point until the
  final ratio.
- The applet takes the plain route, a fresh run of roots for every number. Briggs
  saved labour with shortcuts that are left out here.

## Files

| File | What it is |
|---|---|
| `applets/briggs/index.html` | The page |
| `src/applets/briggs/main.ts` | Stages, URL, the roots table, wiring |
| `src/applets/briggs/model.ts` | Fixed-point roots, the method, error parts, building a row |
| `src/applets/briggs/chart.ts` | The error chart |
| `src/applets/briggs/model.test.ts` | Tests |
