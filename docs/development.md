# Development guide

## Running

Needs Node 24.

```bash
npm install
npm run dev        # http://localhost:5173, with every applet under /applets/<name>/
npm test           # Vitest: engine and applet model tests
npm run typecheck  # tsc --noEmit
npm run build      # typecheck, then a static site in dist/
npm run preview    # serve dist/ locally
```

Stack: Vite (multi-page), TypeScript in strict mode with
`noUncheckedIndexedAccess`, Vitest. No UI framework: each applet renders its own
DOM and SVG.

## Layout

```
index.html                  hub page linking all six applets
applets/<name>/index.html   one page per applet
src/engine/                 the table engine (see engine.md)
src/ui/                     TableView, and feet-and-inches / number formatting
src/styles/base.css         tokens and the two materials, paper and night
src/styles/workbook.css     the book, the working list, actions, the error budget
src/styles/chart.css        chart anatomy, legend keys, tooltips, table views
src/applets/<name>/         main.ts, model.ts (+ tests), drawing modules, <name>.css
docs/                       these pages
```

## Adding an applet

1. Create `applets/<name>/index.html`. Copy an existing page's head: it links
   `../../src/styles/base.css` and loads `../../src/applets/<name>/main.ts` as a
   module.
2. Create `src/applets/<name>/` with `main.ts` (imports `workbook.css`,
   `chart.css` if needed, and its own CSS), a pure `model.ts`, and
   `model.test.ts`.
3. **Register the page in `vite.config.ts`** under `build.rollupOptions.input`.
   Without this it works in `npm run dev` but is missing from the build.
4. Add a card to the hub `index.html`, a row to the README and `docs/README.md`,
   and a docs page.

## Conventions

- **Estimate before the book.** The table host gets the `closed` class, with a
  `data-closed-msg`, until an estimate is in. It is greyed out and unclickable.
- **URL state.** Read the starting setup from `location.search`, validate it, fall
  back to the default, and write it back with `history.replaceState` as it
  changes, so a video can link to an exact setup.
- **Models are pure.** Everything worth testing lives in `model.ts` with no DOM.
- **Charts** are SVG drawn at their real pixel width (a `ResizeObserver` redraws
  them). Two or more series get a legend; one series is named by its heading.
  Every chart has a crosshair tooltip and a "Show as a table" `<details>`.
- **Materials.** `.paper` for the book and working; `.night` for the digital
  lens. Colour tokens: `--paper`, `--ink`, `--pencil`, `--night`, `--chalk`,
  `--chalk-soft`, `--lens`, `--rim`, `--good`.
- **Phones.** Check every page at 375×812. Nothing may overflow sideways.

## Deploying

Every push to `main` runs [the Pages workflow](../.github/workflows/pages.yml):
`npm ci`, `npm test`, `npm run build`, then publishes `dist/` to
https://imediacorp.github.io/GlassBox/. A failing test stops the deploy.
`base: './'` keeps every link relative, so the site works under the `/GlassBox/`
path.

Check a deploy with:

```bash
gh run list --workflow pages.yml --limit 3
```
