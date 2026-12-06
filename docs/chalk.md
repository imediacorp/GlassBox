# Chalk, String & Stake

**Live:** https://imediacorp.github.io/GlassBox/applets/chalk/\
**Teaching it:** [teacher guide](teachers/chalk.md)\
**Habit:** a 3-4-5 triangle makes a right angle; two tapes crossing make a point.
A crew with tapes, stakes and string can lay out a court as square as a laser, if
it checks its work.

## How it works

You lay out a half court, 50 ft wide and 42 ft deep, from one corner stake. Each
step names the point to stake and the tapes to pull. Drag the stake to where the
tapes say; when you drive it, it lands up to a small random slip away from where
you held it, as a real stake does.

The 16 steps:

1. Stake the far corner of the baseline
2. Choose a triangle: 3-4-5, 6-8-10 or 15-20-25 ft
3. Mark the long leg
4. Raise the right angle
5. Run out the sideline
6. Close the rectangle
7. Check the diagonals (they must match for the court to be square)
8. Find the basket
9. Find the free-throw line
10. Mark the lane on the baseline
11. …and from the other corner
12. Square the lane
13. …and the other side
14. Swing the free-throw circle
15. Swing the 3-point arc
16. The audit: every mark against the blueprint, with error arrows drawn 20
    times life size

If the diagonals differ by more than ½″, the court is out of square; you can
re-do the right angle or carry on. After the audit you can lay it out again with a bigger triangle. The crew notebook keeps a log of
every stake.

## Controls

| Control | Effect |
|---|---|
| Drag the stake | Hold it where the tapes cross. Along a line, it slides only along that line. |
| Pull the tapes to the marks | Move the stake to where the tapes say. |
| Drive the stake | Commit the stake, with the crew's slip. |
| Triangle | 3-4-5 ft, 6-8-10 ft or 15-20-25 ft. Each shows how far a slip at its corner can swing the sideline at half court. |
| Re-do the right angle / Carry on | Offered after the diagonals check |
| Try a bigger triangle / Start over | Offered after the audit |
| The crew | Careful (⅛″ slip), Steady (¼″, default), Playground (½″) |
| Loupe | A 1.2 ft close-up around the stake |

## URL parameters

`?seed=42&crew=playground`

| Parameter | Meaning |
|---|---|
| `seed` | Positive integer. Fixes the random slips, so everyone following a video gets the same court. Random if missing. |
| `crew` | `careful`, `steady` or `playground`. Default `steady`. |

## Settings in the code

| Setting | Where | Value |
|---|---|---|
| `COURT` | `src/applets/chalk/model.ts` | width 50, length 42, lane 12, freeThrow 19, basket 5.25, circle 6, three 19.75 (ft; US high-school markings) |
| `TRIANGLES` | `src/applets/chalk/model.ts` | k = 1, 2, 5 (legs 3k and 4k, hypotenuse 5k) |
| `CREWS` | `src/applets/chalk/model.ts` | slips 1/96, 1/48, 1/24 ft |
| `STEPS` | `src/applets/chalk/model.ts` | the 16 steps above |
| `MAG` | `src/applets/chalk/main.ts` | 20: error-arrow magnification in the audit |
| `SQUARE`, `CLOSE` | `src/applets/chalk/main.ts` | diagonals count as square within ½″; a mark is close within 1″ |
| `LOUPE_FT` | `src/applets/chalk/court.ts` | 1.2 ft across |

## Model notes

- Slips are random in direction and up to the crew's size, from a seeded
  generator (mulberry32), so a seed replays exactly.
- Tapes are taken as exact; only the stakes slip.

## Files

| File | What it is |
|---|---|
| `applets/chalk/index.html` | The page |
| `src/applets/chalk/main.ts` | State, steps, URL, wiring |
| `src/applets/chalk/model.ts` | Court, triangles, crews, steps, circle crossings, audit |
| `src/applets/chalk/court.ts` | Court drawing and the loupe |
| `src/applets/chalk/model.test.ts` | Tests |
