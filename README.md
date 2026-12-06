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

## Layout

| Path | What it is |
|---|---|
| `src/engine/` | The Castle table engine: builds five-figure tables (logs, natural sin/cos/tan) in the book's layout, and traces every look-up step, forward and inverse. |
| `src/ui/` | Shared pieces: the book-page table view, feet-and-inches formatting. |
| `src/styles/base.css` | The two materials: *paper* for the book, *night* for the digital lens. |
| `applets/<name>/index.html` | One page per applet, so each can be linked from a video description. Register new pages in `vite.config.ts`. |
| `src/applets/<name>/` | The applet's code. |

## Notes on the tables

- Logarithms, sines and cosines use one block of mean differences per row, like
  the book; that is good to within 1–2 in the last figure everywhere.
- Tangents use proportional parts of the actual step to the next entry. A row
  average is off by 5 units at 45° and 18 at 60°. Past the high seventies even
  that fails, and the table view omits the differences, as printed tables do.

## License

MIT. See [LICENSE](LICENSE). Copyright (c) 2026 INTERMEDIA COMMUNICATIONS CORP.
