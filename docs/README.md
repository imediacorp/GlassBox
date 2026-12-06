# GlassBox documentation

Seven applets, one habit each. Every applet follows the same rhythm:

1. **Estimate first.** The book stays closed (greyed and unclickable) until you
   have written down a guess.
2. **Look it up the way the book does,** step by step, with every figure shown.
3. **Check against the world** (a tape, the sun, the true value), and see the
   error broken down by where it came from.

| Applet | Habit | Live | Docs |
|---|---|---|---|
| The Virtual Clinometer | Rise over run: a tangent, in both directions | [open](https://imediacorp.github.io/GlassBox/applets/clinometer/) | [clinometer.md](clinometer.md) |
| The Mean Difference Microscope | Between two printed entries, the curve is a straight line, until it isn't | [open](https://imediacorp.github.io/GlassBox/applets/microscope/) | [microscope.md](microscope.md) |
| Chalk, String & Stake | 3-4-5 triangles and tapes lay out a square court | [open](https://imediacorp.github.io/GlassBox/applets/chalk/) | [chalk.md](chalk.md) |
| Sun & Shadow | Find true north from a stake's shadow, then turn the court out of the glare | [open](https://imediacorp.github.io/GlassBox/applets/sun/) | [sun.md](sun.md) |
| Characteristic First | Settle the power of ten before you open the log table | [open](https://imediacorp.github.io/GlassBox/applets/characteristic/) | [characteristic.md](characteristic.md) |
| Build Your Own Castle Table | Make a logarithm from square roots, as Briggs did | [open](https://imediacorp.github.io/GlassBox/applets/briggs/) | [briggs.md](briggs.md) |
| Today's Castle Table | A computer is a table with more figures: the same habits apply | [open](https://imediacorp.github.io/GlassBox/applets/float/) | [float.md](float.md) |

Also:

- [Teacher guides](teachers/README.md): a lesson outline, discussion questions,
  misconceptions, a no-hints check and an answer key for every applet.
- [The table engine](engine.md): how the five-figure tables are built and how
  look-ups are traced.
- [Development guide](development.md): running, testing, adding an applet,
  shared styles, and deploying.

## Settings at a glance

Each applet keeps its starting point in the URL, so a video description can link
straight to a particular setup. Unknown or out-of-range values are ignored and the
default is used.

| Applet | URL parameters | Example |
|---|---|---|
| Clinometer | none (settings are on the page) | `applets/clinometer/` |
| Microscope | `t` table (`sin`, `log`, `tan`), `n` argument index, `z` zoom 0–1 | `applets/microscope/?t=tan&n=5043&z=0.5` |
| Chalk | `seed` positive integer, `crew` (`careful`, `steady`, `playground`) | `applets/chalk/?seed=42&crew=playground` |
| Sun & Shadow | `lat` −60 to 60, `day` 1 to 365 | `applets/sun/?lat=51&day=172` |
| Characteristic First | `p` problem id (`paint`, `light`, `fall`, `growth`, `fold`, `ball`) | `applets/characteristic/?p=fold` |
| Briggs | `x` number 1–9.999 (up to four figures), `d` figures kept, 6–30 | `applets/briggs/?x=3.142&d=12` |
| Today's Castle Table | `x` positive decimal (up to 15 figures each side of the point), `m` machine (`book`, `single`, `double`) | `applets/float/?x=0.1&m=single` |

All links are relative to `https://imediacorp.github.io/GlassBox/`.
