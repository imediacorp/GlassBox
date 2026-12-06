# GlassBox teacher guides

GlassBox is a set of seven free browser applets built on Frank Castle's
*Five-Figure Logarithmic and Other Tables*. Before pocket calculators, books of
tables like this one carried much of the world's everyday calculation. Each applet takes one idea from the
book apart so students can see how it works, and each pairs with a video in the
series.

The applets don't teach the book for its own sake. They teach three habits that
matter just as much when the numbers come from a calculator, a spreadsheet or an
AI:

1. **Estimate first.** Know roughly how big the answer should be before you look
   it up.
2. **Know where the numbers came from.** Every printed value was made by someone,
   by a method, with limits.
3. **Know where the error comes from.** Break the error into its sources (the
   table, the instrument, the rounding) and you know which one to fix.

> **Status.** These applets and guides have not yet been tried in a classroom.
> Timings and grade levels are estimates. If you use them, we'd like to hear what
> happened: where students got stuck, what took longer, what you changed.

## The guides

| Applet | Big idea | Suggested level | Time | Guide |
|---|---|---|---|---|
| The Virtual Clinometer | Height = distance × tangent; a misread angle costs inches | Grades 9–11 (right-triangle trig) | 35–45 min | [clinometer.md](clinometer.md) |
| The Mean Difference Microscope | Zoom in far enough and a curve is a straight line, until it isn't | Grades 10–12 | 30–40 min | [microscope.md](microscope.md) |
| Chalk, String & Stake | A 3-4-5 triangle makes a right angle; bigger triangles make better ones | Grades 8–10 (Pythagorean theorem) | 40–50 min | [chalk.md](chalk.md) |
| Sun & Shadow | Two equal shadows find true north | Grades 9–12; earth science, physics | 40–50 min | [sun.md](sun.md) |
| Characteristic First | Settle the power of ten before you find the digits | Grades 10–12 (logs, scientific notation) | 30–45 min | [characteristic.md](characteristic.md) |
| Build Your Own Castle Table | Logarithms from nothing but square roots, and why precision runs out | Grades 11–12, intro college | 35–45 min | [briggs.md](briggs.md) |
| Today's Castle Table | A computer is a table with more figures; the same habits apply | Grades 10–12, computer science | 40–50 min | [float.md](float.md) |

One suggested order is Characteristic First, then the Clinometer, the
Microscope, Briggs and Today's Castle Table, a path from "how big?" to "how
much can I trust it?". Chalk, String & Stake and Sun & Shadow stand alone and work
well as project days.

## Every guide has

- **At a glance:** level, time, what students need to know already, and links
  that open the applet set up for the lesson.
- **Learning goals.**
- **Before, during and after:** a lesson outline you can follow as it stands or
  cut down.
- **Discussion questions,** with notes on what a strong answer includes.
- **Misconceptions** to expect, and what to say.
- **A no-hints check:** the same skill without the applet's scaffolding. Transfer
  doesn't happen on its own; this is the cheapest way to see whether it did.
- **Answer key:** the numbers the applet will show.
- **Bridge to today:** where the same idea turns up now.
- **Possible standards links.** These are suggestions against the Common Core;
  check them against your own framework.

## Routines that work across all seven

**Estimate before the book.** Every applet keeps its table locked until a guess is
in. Make that a class norm: guesses go on the board, by name or anonymously, before
anyone opens the book. A wrong estimate is data, not failure. The interesting
question is always *why* it was off.

**Pause, predict, play.** When using the videos, stop at each question the
presenter asks, have students commit to an answer (on paper or on a mini
whiteboard), then open the applet link from the video description, which lands
on exactly that setup.

**Driver and recorder.** In pairs, one student drives the applet and the other
keeps the paper record: estimates, readings, the final error and where it came
from. Swap at each stage. The recorder's sheet is your evidence of learning.

**Red-pencil debrief.** Each applet ends by breaking the error into its sources.
Close the lesson by asking each pair: *What was the biggest source of error, and
what would you change to shrink it?* One sentence each, on the way out.

## Practical notes

- **Devices.** Any up-to-date browser on a laptop, Chromebook, tablet or phone. No
  logins, no installs, and the applets contain no tracking. Laptops are easier for the applets with
  dragging (Clinometer, Chalk, Sun).
- **Linking.** Each applet keeps its setup in the URL, so you can post a link that
  opens a particular problem, number or latitude. The settings for each are in the
  [applet docs](../README.md#settings-at-a-glance).
- **Accessibility.** The workbook, prompts and answers are ordinary HTML, and
  every chart has a "Show as a table" view. Some tasks rely on dragging inside a
  drawing; keyboard and screen-reader support for those has not been fully
  checked. Plan a partner role for any student who can't drag.
- **Offline.** The site is static. If your network is unreliable, a technician can
  build it once (`npm run build`) and serve the `dist/` folder locally.
