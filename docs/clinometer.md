# The Virtual Clinometer

**Live:** https://imediacorp.github.io/GlassBox/applets/clinometer/\
**Teaching it:** [teacher guide](teachers/clinometer.md)\
**Habit:** height = baseline × tan(angle). Turn a slope into an angle with an
inverse look-up, and an angle back into a height with a forward one.

## The two tasks

The tabs at the top switch between them. Each runs in six steps.

### 1 · Set the rim at 10 ft

You are raising a backboard. The rim must end up at regulation height, 10 ft.

1. **Estimate** the sighting angle before the book opens.
2. **Find the row** in the natural-tangent table for rise ÷ run, where
   rise = 10 ft − eye height and run = the baseline.
3. **Find the cell,** the last printed entry at or below the target.
4. **Find the proportional parts** for the minutes left over.
5. **Align:** the instrument is set to that angle (rounded to its graduation) and
   the backboard is raised onto the sight line.
6. **Reveal:** a tape gives the true rim height, and the error budget shows what
   the table's whole minutes and the instrument's graduation each cost.

### 2 · Measure a rim

Someone else bolted up a rim between 9 ft 3 in and 10 ft 9 in (never within about
an inch of 10 ft). Your job is to find out how high it is.

1. **Aim** the instrument at the rim.
2. **Estimate** the height.
3. **Read the cell** for the instrument reading in the tangent table.
4. **Read the proportional parts.**
5. **Multiply** by the baseline and add the eye height.
6. **Reveal:** the tape, and the breakdown of the error.

## Controls

| Control | Range | Default | Effect |
|---|---|---|---|
| Baseline | 5–40 ft, in ½ ft steps | 20 ft | Distance from the instrument to the plumb line under the rim. You can also drag the observer in the scene. |
| Eye height | the ground (on a stake), kneeling (3 ft), standing (5 ft) | ground | Where the sight line starts. |
| Instrument | see below | Protractor & plumb bob | How finely the angle can be read. |

| Instrument | Reads to |
|---|---|
| Protractor & plumb bob | the nearest degree |
| Protractor, read carefully | the nearest half degree |
| Clinometer with vernier | the nearest 10 minutes |
| Theodolite | the nearest minute |

## The chart: what a misread angle costs

Misreading by half a graduation changes the height by
δH = B · sec²θ · δθ. For a fixed height that is smallest at 45°, standing as far
back as the rim is above your eye. The chart plots this against the baseline and
marks the best place to stand; hover for values, or open the table view.

On phones the scene shows only the ground in use (out to the next 5 ft mark past
the observer, never less than 15 ft) so the figures stay readable.

## Settings in the code

| Setting | Where | Value |
|---|---|---|
| `REGULATION_RIM` | `src/applets/clinometer/model.ts` | 10 ft |
| `INSTRUMENTS` | `src/applets/clinometer/model.ts` | the four instruments above; `graduation` is in minutes of arc |
| `MIN_BASELINE`, `MAX_BASELINE` | `src/applets/clinometer/main.ts` | 5 and 40 ft (keep the `#baseline` slider in `applets/clinometer/index.html` in step) |
| Task 1 rim | `state.rim` in `main.ts` | random 8.2–9.2 ft before it is raised |
| Task 2 rim | `hiddenRimHeight()` in `main.ts` | random 9.25–10.75 ft, not within 0.1 ft of 10 |

## Files

| File | What it is |
|---|---|
| `applets/clinometer/index.html` | The page |
| `src/applets/clinometer/main.ts` | State, steps, and wiring |
| `src/applets/clinometer/model.ts` | Geometry, instrument reading, error budgets |
| `src/applets/clinometer/scene.ts` | The side-on scene: observer, sight line, pole and backboard |
| `src/applets/clinometer/errorChart.ts` | The misread-angle chart |
| `src/applets/clinometer/model.test.ts` | Tests |
