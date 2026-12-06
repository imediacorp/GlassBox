# Teacher guide: Sun & Shadow

## At a glance

| | |
|---|---|
| **Big idea** | The shadow of a stake is shortest when the sun crosses the meridian. Mark the shadow tip twice at the same length, morning and afternoon, and the line from the stake to the midpoint points true north. Then use it to turn a court out of the sun. |
| **Level** | Grades 9–12. Fits geometry, trigonometry, earth science or physics. |
| **Time** | 40–50 minutes. |
| **Students need** | Angles and bearings; tangent as rise over run; the idea that the sun's height changes through the day and the year. |
| **Open** | A spring day at 40° N: https://imediacorp.github.io/GlassBox/applets/sun/?lat=40&day=110 |
| **Docs** | [Applet reference](../sun.md) |

## Learning goals

Students will be able to:

1. Find a noon shadow length from the sun's angle using a tangent table.
2. Explain why two equal shadows, morning and afternoon, are symmetric about
   north–south, and use them to find true north.
3. Name the sources of error in the method (the sun's drift between marks, the
   timing, the blurred shadow edge) and which is largest.
4. Use the result to make a design decision: which way to turn the court.

## Before (5 minutes)

**Hook:** *"Your phone's compass points to magnetic north, which can be many
degrees off true north, and the street grid near the school isn't true either.
Without a compass or GPS, how do you find true north?"*

Estimate as a class: *"A stake 4 feet tall, at noon on 20 April, here. How long is
its shadow: shorter or longer than the stake?"* Collect guesses. (At 40° N, it's
about 2.2 ft.)

## During (30–40 minutes)

1. **Estimate, then the book.** The applet works out the sun's angle from the
   meridian (|latitude − declination|) and students look up its tangent: shadow =
   4 ft × tan of that angle.
2. **Morning.** Students scrub the clock and mark the shadow tip. A string is
   swung from the stake at that length.
3. **Afternoon.** They scrub forward until the tip touches the string again, and
   mark it.
4. **North.** The line from the stake to the midpoint of the two marks is north.
   The yard's fence is deliberately 8–30° off north, so the street grid can't be
   trusted.
5. **The error budget** splits the error into drift (the sun moved north or south
   a little between marks), timing (where the second mark fell against the
   string) and blur (the soft shadow edge, from the sun's width).
6. **Turn the court.** Students rotate the court and read the glare chart:
   minutes per day the sun is within 20° of a shooter's line of sight.

**Then vary it:** latitude (try 0°, 51° and −34°) and date (21 June, 21 December).
What changes about the method? What doesn't?

## After (5–10 minutes)

Red-pencil question: *"Which error was biggest, and how would you shrink it?"*
(Usually timing or blur. Marking further from noon, when the shadow tip moves
faster, helps.) Then the design question: *"Which way should a new outdoor court
face, and why?"*

## Discussion questions

1. **Why do equal shadows work?** The sun's path is symmetric about the meridian:
   it is as high at 10 a.m. solar time as at 2 p.m., so equal lengths are mirror
   images across north–south.
2. **Why not just mark the shortest shadow at noon?** Near noon the shadow length
   barely changes, so the shortest one is hard to pick; equal lengths far from
   noon are much sharper.
3. **Why doesn't clock noon work?** Time zones, daylight saving, and the equation of
   time move solar noon by up to an hour or more from 12:00 on the clock. The
   applet uses solar time throughout.
4. **What happens in the southern hemisphere?** The noon shadow points south;
   the method still finds north, as the opposite direction.
5. **Why does the glare chart favour north–south courts?** The sun rises in the
   east and sets in the west, low in the sky, right in line with an east–west
   court.

## Misconceptions

| Students say | Try |
|---|---|
| "The sun is due south at 12:00." | Show solar time on the clock; then ask what daylight saving does. |
| "The shadow always points north." | Set the latitude to −34° in June, or 0° at the equinox (almost no shadow). |
| "Magnetic north is true north." | Magnetic declination can be several degrees and drifts year to year. |
| "Longer shadows mean the sun is farther away." | It's the angle, not the distance: shadow = stake × tan(angle from overhead). |

## No-hints check

Without the applet: *"At noon a 4 ft stake casts a 3 ft shadow. What angle is
the sun from overhead? From the horizon?"*

Answer: tan θ = 3 ÷ 4 = 0.75, so θ ≈ 36°52′ from overhead, and 53°8′ above the
horizon.

## Answer key

Noon shadow of a 4 ft stake (solar time, no refraction):

| Place and date | Sun from overhead | Shadow |
|---|---|---|
| 40° N, 20 April (day 110) | 28°46′ | 2.20 ft |
| 40° N, 21 June | 16°33′ | 1.19 ft |
| 40° N, 21 December | 63°25′ | 7.99 ft |
| 51° N, 21 June | 27°33′ | 2.09 ft |
| 34° S, 21 June | 57°27′ | 6.27 ft |

Glare averaged over the year at 40° N: a north–south court gets about 5 minutes a
day in a shooter's eyes, an east–west court about 140.

The fence angle is random each load, so north-finding answers differ by pair;
the error budget is the thing to compare.

## Bridge to today

Solar panel installers, architects planning daylight, and anyone placing a
sports field still do this calculation, with software. Phone compasses are
easily thrown off by steel and electronics nearby; the shadow method needs only
the sun. Ask: *how would you check your phone's compass?*

## Possible standards links

- Common Core HSG-SRT.C.8: use trigonometric ratios to solve right triangles in
  applied problems.
- Common Core HSG-MG.A.3: apply geometric methods to design problems.
- NGSS MS-ESS1-1: a model of the Earth–sun system that explains patterns such as
  the seasons.

## Practical notes

- Best done with a real stake on a sunny day as a follow-up: a broom handle in a
  bucket of sand works.
- Latitude is limited to ±60°, where the method and the model behave well.
- The model leaves out refraction and terrain; it's good to a fraction of a
  degree.
