# Teacher guide: The Virtual Clinometer

## At a glance

| | |
|---|---|
| **Big idea** | Height = distance × tangent of the angle. Going one way (angle to height) is a forward look-up; going the other (height to angle) is an inverse one. A misread angle costs inches, and how many depends on where you stand. |
| **Level** | Grades 9–11. Works as a first use of the tangent ratio or as practice after it. |
| **Time** | 35–45 minutes (both tasks), or 20 minutes for one. |
| **Students need** | Similar right triangles; "rise over run"; reading a table. No calculator needed. |
| **Open** | https://imediacorp.github.io/GlassBox/applets/clinometer/ |
| **Docs** | [Applet reference](../clinometer.md) |

## Learning goals

Students will be able to:

1. Explain the tangent of an angle as rise ÷ run, and use it to find a height from
   a distance and an angle.
2. Use a printed tangent table forwards (angle → tangent) and backwards
   (tangent → angle), including the proportional parts for minutes between
   entries.
3. Say how the precision of an instrument limits the precision of the answer, and
   choose a better place to stand.

## Before (5 minutes)

**Hook:** *"A basketball rim must be exactly 10 feet up. You have a tape measure
that only reaches the ground, and a protractor. How do you check it?"* Take two or
three ideas. Someone usually suggests a ladder; ask what you'd do for a flagpole.

Then the estimate, as a class: *"Lie on the ground 20 feet from the pole and look
up at the rim. Roughly what angle?"* Collect guesses on the board. Most land
between 20° and 45°.

## During (25–35 minutes)

**Task 1 · Set the rim at 10 ft.** Pairs, driver and recorder.

1. The applet asks for an estimate of the angle before the book opens.
2. Rise ÷ run = 10 ÷ 20 = 0.50000. Students find the row in the tangent table, the
   cell just below 0.50000, then the proportional part for the extra minutes.
3. The instrument is set to that angle (rounded to its graduation) and the
   backboard is raised onto the sight line.
4. The tape reveals the true height, and the error is broken down: how much from
   the table's whole minutes, how much from the instrument.

Look for: students who stop at the cell and skip the proportional parts. Ask
them what the difference between the cell and the target means.

**Task 2 · Measure a rim.** Someone else bolted up a rim between about 9′3″ and
10′9″. Students aim, estimate, read the tangent for the instrument's angle,
multiply by the baseline, add eye height, and check with the tape.

**Then vary one thing at a time:** change the instrument from protractor to
theodolite, the baseline from 40 ft to 10 ft, the eye height from the ground to
standing. Have recorders log the error each time.

## After (5 minutes)

Red-pencil debrief: *"What was your biggest source of error, and what would you
change?"* Point to the chart *What a misread angle costs*: the error is smallest
when you stand as far back as the rim is above your eye (a 45° sight line).

## Discussion questions

1. **Why is the error smallest at 45°?** Strong answers notice that near 90° a
   tiny change in angle swings the height enormously (the tangent shoots up), and
   near 0° you're far away, so a small angle covers a long way. 45° balances them.
2. **Why does standing at eye height 5 ft change the angle you need?** The rise is
   now 10 − 5 = 5 ft, not 10.
3. **The book gives whole minutes. Is that ever the biggest error?** Only with the
   theodolite; with a protractor, the instrument swamps the table.
4. **How would a surveyor measure a building you can't walk up to?** Two
   sightings from two distances; leads to a two-angle problem.

## Misconceptions

| Students say | Try |
|---|---|
| "A better instrument always fixes it." | Show the theodolite at 40 ft from the ground: the instrument is excellent, but the table's minute steps still show. |
| "Tangent is opposite over hypotenuse." | Draw the triangle on the scene: rise is opposite, run is adjacent; the sight line is the hypotenuse and isn't used. |
| "Standing closer is always more accurate." | Try 5 ft with a protractor. The angle is steep and a degree costs more. |
| Reads the proportional part as degrees rather than minutes | The mean-difference columns are in minutes; one degree is 60 of them. |

## No-hints check

Without the applet: *"You stand 30 ft from a flagpole, eye 5 ft above the ground,
and read 40° to the top. Using tan 40° = 0.83910, how tall is the pole? If your
protractor reads only to the nearest degree, roughly how far off could you be?"*

Answer: 5 + 30 × 0.83910 = 30.2 ft. The tangent changes by about 0.03 per degree
around 40°, so half a degree is about ±0.45 ft, roughly ±5 inches.

## Answer key

| Setup | Value |
|---|---|
| 20 ft baseline, eye on the ground: tan θ = 0.50000 | θ = 26°34′ from the book (exactly 26°33.9′) |
| Misreading by half a graduation, 20 ft, ground | protractor ±2.6″, half degree ±1.3″, vernier ±0.4″, theodolite ±0.04″ |
| Same at the best place (10 ft) | protractor ±2.1″ |
| Same at 40 ft | protractor ±4.5″ |
| Standing (eye 5 ft), 15 ft back | protractor ±1.7″ |

Task 2 rims are random each time; the tape always gives the truth.

## Bridge to today

Rangefinders, phone "measure" apps and laser levels all do this calculation. Their
spec sheets quote an angle precision, and the same tangent sets how that turns
into height. When a phone app says a wall is 2.43 m tall, ask how many of those
figures its sensor can actually support.

## Possible standards links (Common Core)

- HSG-SRT.C.6: side ratios in right triangles define the trigonometric ratios.
- HSG-SRT.C.8: use trigonometric ratios to solve right triangles in applied
  problems.
- HSN-Q.A.3: choose a level of accuracy appropriate to limitations on
  measurement.

## Practical notes

- Dragging the observer changes the baseline; the slider does the same for anyone
  who can't drag.
- On phones the scene shows only the ground in use, so the picture rescales as the
  baseline changes.
- The hidden rim in Task 2 changes on every reload, so pairs can't copy answers.
