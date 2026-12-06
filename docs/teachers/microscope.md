# Teacher guide: The Mean Difference Microscope

## At a glance

| | |
|---|---|
| **Big idea** | A table prints only every so often; between entries you draw a straight line. Zoom in far enough and any smooth curve looks straight, which is why that works. Where the curve bends hard, it stops working. |
| **Level** | Grades 10–12. A concrete first look at local linearity before calculus, or a revisit of it during. |
| **Time** | 30–40 minutes. |
| **Students need** | Slope of a line; linear interpolation, or proportion ("three-fifths of the way"). |
| **Open** | Start at sin 32°27′: https://imediacorp.github.io/GlassBox/applets/microscope/?t=sin&n=1947&z=0.2 |
| **Docs** | [Applet reference](../microscope.md) |

## Learning goals

Students will be able to:

1. Interpolate between two table entries in proportion, and say what assumption
   that makes.
2. Explain why the assumption is good when the step is small compared with how
   fast the curve bends.
3. Find where a table's straight-line rule fails, and say why tables print
   differences differently there.

## Before (5 minutes)

**Hook:** write two entries on the board: *sin 32°24′ = 0.53583* and
*sin 32°30′ = 0.53730*. *"What's sin 32°27′?"* Most students halve the gap. Ask:
*"What did you just assume about the sine curve?"* Get to "it's a straight line
between them," and write that assumption on the board to come back to.

## During (20–30 minutes)

1. **Interpolate first.** With practice mode on, students give the in-between
   value before the book shows its mean differences. Recorders note each guess and
   the book's answer.
2. **Zoom.** Use *Whole table*, *One row*, *One step*. At the whole table, the sine
   is obviously curved; at one step, the curve and the straight line can't be told
   apart by eye.
3. **The gap plot.** It shows how far the straight line misses the truth, in units
   of the fifth figure. For sin 32°27′ it is well under one unit: the five
   figures are safe.
4. **Go somewhere hard.** Switch to the preset *tan 84° 3′*. The gap is now tens
   of units, and the *Where straight lines fail* chart climbs steeply near 90°.
   Turn on *Compare a single row-average block* to see why tangent tables need
   different differences.
5. **Logs.** Try *log 2.3456* and *log π*. The log curve bends most near 1 and
   least near 10; ask pairs to predict where on the failure chart the log table is
   worst before they look.

## After (5 minutes)

Return to the assumption on the board. *"When is 'straight between entries' safe?"*
Aim for: when the step is small compared with how quickly the curve turns. Then the
red-pencil question: *"For tan 84°, what would you change: a finer table, or a
different rule?"*

## Discussion questions

1. **Why does halving the step cut the straight-line error to about a quarter?**
   The sag of a curve below its chord grows with the square of the step. (A good
   hook into second derivatives later.)
2. **Why do the book's tangent pages stop printing differences in the high
   seventies?** The steps grow so fast that one block per row would be wrong by
   more than the fifth figure; even the local step fails.
3. **The mean differences are averages along a row. When is an average good
   enough?** When the steps along the row are nearly equal: rows where the curve is
   gentle.
4. **Where else do we draw straight lines between data points?** Line charts,
   GPS tracks between fixes, animation keyframes.

## Misconceptions

| Students say | Try |
|---|---|
| "Interpolation is exact if you're careful." | Show the gap plot at tan 84° 3′: careful arithmetic, wrong assumption. |
| "If it looks straight it is straight." | Zoom to one step at tan 84° and turn on the row-average comparison. |
| Interpolates the wrong way on a falling table (cosine) | Ask whether the value should go up or down between the entries. |
| Thinks the last figure of a table is exact | Every entry is itself rounded; ±½ unit is built in before you interpolate. |

## No-hints check

Without the applet: *"log 3.140 = 0.49693 and log 3.150 = 0.49831. Estimate
log 3.1416. Would you trust all five figures? Why?"*

Answer: 0.49693 + 0.16 × 138 units ≈ 0.49693 + 0.00022 = 0.49715 (the true value
is 0.497150). Yes: the log curve barely bends over a step this small near 3.

## Answer key

| Look-up | Book | True value | Note |
|---|---|---|---|
| sin 32°27′ | 0.53657 | 0.5365634 | Off by about 1 in the last figure: rounding, not the straight line |
| log 2.3456 | 0.37025 | 0.3702540 | Right |
| log π (3.1416) | 0.49715 | 0.4971509 | Right |
| tan 26°34′ | 0.50003 | 0.5000352 | The hoop from the Clinometer: right |
| tan 84°3′ | 9.59558 | 9.594902 | Off by about 68 in the last figure |

## Bridge to today

Graphics cards, audio resampling and GPS all interpolate between stored or
measured values all the time. A spreadsheet's line chart draws straight lines
between your data points too. The question is always the same: is the step small
compared with how fast things change?

## Possible standards links (Common Core)

- HSF-IF.B.6: calculate and interpret the average rate of change over an
  interval.
- HSF-TF.A.2: extend trigonometric functions using the unit circle (context for
  the sine and tangent curves).
- HSN-Q.A.3: choose a level of accuracy appropriate to limitations on
  measurement.

## Practical notes

- The URL updates as students move, so they can paste a link into their write-up
  for any look-up they want to show.
- Clicking a row on the failure chart jumps there; it's the quickest way to
  explore.
