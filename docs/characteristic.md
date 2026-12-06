# Characteristic First

**Live:** https://imediacorp.github.io/GlassBox/applets/characteristic/\
**Teaching it:** [teacher guide](teachers/characteristic.md)\
**Habit:** the log table only gives you the figures. Before you open it, work out
the characteristic (the power of ten) of every number, so the answer's size is
settled before its digits are.

## How it works

1. **Estimate** the answer in round numbers. A hint gives a neutral starting point.
2. **Characteristics:** give the power of ten of every number in the formula.
3. **Look up** each number's figures (the mantissa) in the log table.
4. **Combine:** add the logs, subtract for division, multiply for powers, divide
   for roots. With roots, the characteristic is adjusted first so it divides evenly
   (bar notation, e.g. 1̄.8457).
5. **Point:** read the antilog and place the decimal point from the characteristic.
6. **Done:** your estimate, the table's answer and the true value, side by side.

The ruler of powers of ten shows each number as a rod in its characteristic band,
with your estimate on its own row.

## The problems

| `p` | Title | Formula |
|---|---|---|
| `paint` | Paint for the court | 94 × 50 × 0.00285 |
| `light` | Sunlight's journey | 92,960,000 ÷ 186,282 |
| `fall` | A ball off the rim | √(20 ÷ 32.17) |
| `growth` | Twenty weeks of growth | 1.035²⁰ |
| `fold` | Fold a sheet of paper | 2⁴² × 0.0039 ÷ 63,360 |
| `ball` | Size of the ball | ∛(6 × 0.2618 ÷ 3.1416) |

## URL parameters

`?p=fold` starts on that problem. Default: the first problem.

## Adding a problem

Problems live in `PROBLEMS` in `src/applets/characteristic/model.ts`. Each has:

| Field | Meaning |
|---|---|
| `id` | Short slug, used in the URL |
| `title`, `story`, `unit` | What the learner reads |
| `formula` | HTML for the formula line |
| `terms` | `t(text, num = 1, den = 1)`: each number, raised to the power num/den. `t('186,282', -1)` divides; `t('20', 1, 2)` takes a square root. |
| `hint` | A round-number nudge. Don't use the problem's own numbers. |

Add a test for the new problem's answer in `model.test.ts`.

## Files

| File | What it is |
|---|---|
| `applets/characteristic/index.html` | The page |
| `src/applets/characteristic/main.ts` | Stages, URL, wiring |
| `src/applets/characteristic/model.ts` | Problems, solving, bar notation, judging estimates |
| `src/applets/characteristic/ruler.ts` | The ruler of powers of ten |
| `src/applets/characteristic/model.test.ts` | Tests |
