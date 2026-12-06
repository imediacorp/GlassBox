# Sun & Shadow

**Live:** https://imediacorp.github.io/GlassBox/applets/sun/\
**Teaching it:** [teacher guide](teachers/sun.md)\
**Habit:** the shadow of a stake is shortest when the sun is due south (or north).
Mark the tip of the shadow at two equal lengths, morning and afternoon, and the
line half-way between them points true north. Then turn the court so the sun
isn't in the shooter's eyes.

## How it works

1. **Estimate** the noon shadow of a 4 ft stake.
2. **Book:** the noon shadow is stake × tan|latitude − declination|, looked up in
   the tangent table.
3. **Morning:** scrub the clock and mark the shadow tip. A string is swung from the
   stake at that length.
4. **Afternoon:** mark where the shadow tip touches the string again.
5. **North:** the line from the stake to the midpoint of the two marks is your
   north. The yard fence is deliberately 8–30° off north, so you can't just trust
   the street grid.
6. **Court:** turn the court's long axis and see how many hours a year the sun is
   in a shooter's eyes.

The error in your north is broken down into **drift** (the sun moves north or
south between the marks), **timing** (where the afternoon mark fell against the
string you swung) and **blur** (the shadow's soft edge, from the sun's width).

## Controls

| Control | Range | Default | Effect |
|---|---|---|---|
| Latitude | −60° to 60° | 40° | Where the yard is |
| Date | day 1–365 | 110 (about 20 April) | Sets the sun's declination |
| Clock | sunrise to sunset | 9:00 | Scrub with the slider, or nudge −1 min, −15 s, +15 s, +1 min |
| Court bearing | 0–179° | the fence | Direction of the court's long axis |

The close-up shows 0.6 ft around the shadow tip, so you can see the penumbra.

## The chart: sun in the shooter's eyes

A shooter looks at the rim about 8° above level. When the sun is within 20° of
that line it is glare. The chart plots minutes of glare per day against court
bearing (0–180° in 2° steps), for today and as a year average (52 days sampled),
with a rule at your court. Hover for values; the table view lists them all.

## URL parameters

`?lat=51&day=172`

| Parameter | Meaning |
|---|---|
| `lat` | Integer latitude, −60 to 60 (south negative) |
| `day` | Integer day of the year, 1 to 365 |

The fence angle is random on every load and is not in the URL.

## Settings in the code

| Setting | Where | Value |
|---|---|---|
| `STAKE` | `src/applets/sun/model.ts` | 4 ft |
| `SUN_DIAMETER` | `src/applets/sun/model.ts` | 0.533° |
| `SIGHT_ELEVATION` | `src/applets/sun/model.ts` | 8° |
| `GLARE_CONE` | `src/applets/sun/model.ts` | 20° |
| `SAMPLE_MIN` | `src/applets/sun/model.ts` | glare sampled every 4 minutes |
| `BEARINGS` | `src/applets/sun/model.ts` | 0–180° step 2 |
| `CLOSE_FT` | `src/applets/sun/scene.ts` | 0.6 ft close-up |
| `COURT_LENGTH` | `src/applets/sun/main.ts` | 94 ft (full court, for the map) |
| Fence offset | `state.fence` in `main.ts` | ±8–30° |

## Model notes and limits

- Time is local apparent solar time: noon is when the sun crosses the meridian.
  There's no equation of time or time zone.
- Declination uses Spencer's Fourier series; good to a few hundredths of a degree.
- No atmospheric refraction, terrain or buildings.
- The two shadow marks are matched by bisection on time; the drift error is real,
  because the sun's declination changes a little between them.

## Files

| File | What it is |
|---|---|
| `applets/sun/index.html` | The page |
| `src/applets/sun/main.ts` | State, stages, URL, error budget, wiring |
| `src/applets/sun/model.ts` | Sun position, shadows, north finding, glare |
| `src/applets/sun/scene.ts` | The yard, the close-up and the court map |
| `src/applets/sun/chart.ts` | The glare chart |
| `src/applets/sun/model.test.ts` | Tests |
