# GlassBox

Companion applets for a video series on the habits of mind behind Frank Castle's
*Five-Figure Logarithmic and Other Tables*: old tools, modern lenses.

**Live site:** https://imediacorp.github.io/GlassBox/ (deployed from `main` by
[the Pages workflow](.github/workflows/pages.yml) on every push).

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine and model tests
npm run build    # static site in dist/, ready for GitHub Pages
```

## The applets

Each applet asks for an estimate first, opens the book only after that, and then
checks the answer against the world.

| Applet | Habit of mind | Docs |
|---|---|---|
| [The Virtual Clinometer](https://imediacorp.github.io/GlassBox/applets/clinometer/) | Rise over run: set a rim at 10 ft, or measure one, with the tangent table | [docs](docs/clinometer.md) |
| [The Mean Difference Microscope](https://imediacorp.github.io/GlassBox/applets/microscope/) | Zoom in until the curve between two printed entries is a straight line, and see where it stops being one | [docs](docs/microscope.md) |
| [Chalk, String & Stake](https://imediacorp.github.io/GlassBox/applets/chalk/) | Lay out a square half court with 3-4-5 triangles, tapes and stakes | [docs](docs/chalk.md) |
| [Sun & Shadow](https://imediacorp.github.io/GlassBox/applets/sun/) | Find true north from a stake's shadow, then turn the court out of the glare | [docs](docs/sun.md) |
| [Characteristic First](https://imediacorp.github.io/GlassBox/applets/characteristic/) | Settle the power of ten before opening the log table | [docs](docs/characteristic.md) |
| [Build Your Own Castle Table](https://imediacorp.github.io/GlassBox/applets/briggs/) | Make a logarithm from square roots, as Henry Briggs did | [docs](docs/briggs.md) |
| [Today's Castle Table](https://imediacorp.github.io/GlassBox/applets/float/) | A computer's numbers are a printed table too: storing, adding up, and the step that's too small | [docs](docs/float.md) |

Every applet keeps its setup in the URL, so a video can link straight to it, for
example `applets/sun/?lat=51&day=172`. The full list of settings is in
[docs/README.md](docs/README.md#settings-at-a-glance).

## Documentation

- [Teacher guides](docs/teachers/README.md): lesson outlines, discussion
  questions, misconceptions, no-hints checks and answer keys
- [docs/](docs/README.md): one page per applet (steps, controls, URL parameters,
  tunable constants, model limits, files)
- [The table engine](docs/engine.md)
- [Development guide](docs/development.md): adding an applet, conventions,
  deploying

## Layout

| Path | What it is |
|---|---|
| `src/engine/` | The Castle table engine: builds five-figure tables (logs, natural sin/cos/tan) in the book's layout, and traces every look-up step, forward and inverse. |
| `src/ui/` | Shared pieces: the book-page table view, feet-and-inches formatting. |
| `src/styles/` | `base.css`: the two materials, *paper* for the book and *night* for the digital lens. `workbook.css` and `chart.css`: shared applet and chart styles. |
| `applets/<name>/index.html` | One page per applet, so each can be linked from a video description. Register new pages in `vite.config.ts`. |
| `src/applets/<name>/` | The applet's code: `main.ts`, a pure `model.ts` with tests, drawing modules, styles. |
| `docs/` | Documentation. |

## Notes on the tables

- Logarithms, sines and cosines use one block of mean differences per row, like
  the book; that is good to within 1–2 in the last figure everywhere.
- Tangents use proportional parts of the actual step to the next entry. A row
  average is off by 5 units at 45° and 18 at 60°. Past the high seventies even
  that fails, and the table view omits the differences, as printed tables do.

## License

MIT. See [LICENSE](LICENSE). Copyright (c) 2026 INTERMEDIA COMMUNICATIONS CORP.
