# Talmo UI

[![CI](https://github.com/ilorozco11/talmo-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/ilorozco11/talmo-ui/actions/workflows/ci.yml)
[![Demo](https://img.shields.io/badge/demo-live-111111)](https://ilorozco11.github.io/talmo-ui/)
[![gzip](https://img.shields.io/badge/gzip-10.93%20KB-2e6b46)](https://ilorozco11.github.io/talmo-ui/)
[![deps](https://img.shields.io/badge/dependencies-0-0a0a0a)](https://github.com/ilorozco11/talmo-ui)
[![license](https://img.shields.io/badge/license-MIT-575655)](./LICENSE)

A **zero-dependency** vanilla JS + CSS component library whose look is taken from the public [Talmo](https://codeandchill.store/templates/talmo) studio-planner demo.

**[Live demo](https://ilorozco11.github.io/talmo-ui/)** · [Studio example](https://ilorozco11.github.io/talmo-ui/demo/#studio) · [Component gallery](https://ilorozco11.github.io/talmo-ui/demo/#kit)

![Talmo UI demo](docs/demo.svg)

This is not the paid React app and does not include its drag-to-reschedule engine, task board logic, GSAP motion, auth, or sample studio data. It is a tiny kit: one CSS file of design tokens and classes, plus a small ES module that wires the interactive bits.

## Why this shape

Interactive behaviour is **function-based**, not Web Components. Class-based CSS for static chrome plus `data-tl` hooks is smaller than custom elements + shadow DOM, and the markup stays visible to your own CSS. There are no runtime dependencies.

## Quick start

### CDN (jsDelivr, committed source)

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/ilorozco11/talmo-ui@main/src/talmo.css" />
<script type="module">
  import { toast, theme } from "https://cdn.jsdelivr.net/gh/ilorozco11/talmo-ui@main/src/talmo.js";
  theme.set("light");
  toast.show("Saved");
</script>
```

Minified files in `out/` are produced by `npm run build` and are gitignored (CI rebuilds them for the live demo). To use a minified copy locally:

```bash
git clone https://github.com/ilorozco11/talmo-ui.git
cd talmo-ui
npm install
npm run build
```

```html
<link rel="stylesheet" href="out/talmo.min.css" />
<script type="module" src="out/talmo.min.js"></script>
```

`init()` runs on `DOMContentLoaded` and binds every `data-tl` hook on the page. Urbanist (weights 400–700) is the typeface used by the demo; the CSS falls back to `system-ui`.

Open the showcase locally:

```bash
npm run demo
# http://127.0.0.1:4173/demo/
```

## Markup hooks

| Hook | Role |
| --- | --- |
| `data-tl="tabs"` on a `role="tablist"` | Tabs, arrow keys, moving underline |
| `data-tl="accordion"` | FAQ / fold. Add `data-tl-multi` to allow several open |
| `data-tl="seg"` | Segmented control with a sliding thumb |
| `data-tl="chips"` | Toggle chips. `data-tl-multi` for multi-select |
| `data-tl="switch"` / `data-tl="check"` | `role="switch"` / `checkbox`, Space / Enter |
| `data-tl="stepper"` | Plus / minus with `data-min`, `data-max`, `data-value` |
| `data-tl-open="id"` | Opens a modal, drawer, or finder |
| `data-tl-close` | Closes the top overlay (Escape and scrim also close) |
| `data-tl="menu"` + `aria-controls` | Popover menu |
| `data-tl="finder"` | Command palette (also ⌘K / Ctrl+K) |
| `data-tl="theme"` | Light / dark toggle (`localStorage` key `talmo-ui:theme`) |
| `data-tl="tnav"` / `data-tl="tabbar"` | Positions the current-page pill |

Static pieces — buttons, cards, KPIs, pills, badges, tables, forms, meters, avatars, the day-planner grid — are **CSS classes only**.

## JavaScript API

```js
import {
  init, theme, toast, modal, drawer,
  resolveTheme, filterItems, clamp,
} from "https://cdn.jsdelivr.net/gh/ilorozco11/talmo-ui@main/src/talmo.js";

theme.set("dark");       // "light" | "dark" | "system"
theme.toggle();
toast.show({ message: "Session moved", action: "Undo", onAction() {} });
modal.open("book-modal");
drawer.open("nav-drawer");
```

`init()` is called automatically when the module loads in a browser.

## Components

**Primitives:** `.btn` (`.btn--primary`, `--ghost`, `--sm`, `--lg`, `--danger`, `--block`), `.ibtn`, `.linkbtn`, `.kbd`, `.ico`, `.pill`, `.badge`, `.chip`, `.av` / `.avstack`

**Layout:** `.card` (`.card--flush`, `--well`, `--ink`), `.chead`, `.kpi` / `.kpis`, `.grid` / `.grid2` / `.grid3` / `.stack`, `.top` + `.tnav`, `.tabbar`, `.phead`, `.content`

**Forms:** `.field`, `.input`, `.select`, `.textarea`, `.inwrap`, `.formgrid`, `.switch`, `.check`, `.stepper`, `.drop`

**Feedback:** `.toast`, `.notice`, `.empty`, `.meter`, `.delta`, `.spark`, `.bars`

**Overlays:** `.modal`, `.drawer`, `.pop`, `.finder`, `.scrim`, `.menu__item`

**Patterns:** `.tl` day planner (static), `.plist` project rows, `.cap` capacity, `.frow` files, `.fold` accordion, `.tabs`, `.seg`, `.table`

**Theme tokens** (CSS custom properties on `:root` / `[data-theme="dark"]`): `--bg`, `--card`, `--ink`, `--muted`, `--accent`, `--line`, `--shadow`, `--r-lg` (24px), `--gap` (16px), `--font` (Urbanist), type scale `--fs-2xs`…`--fs-display`, semantic `--good` / `--bad` / `--warn` / `--info`.

Light canvas is stone `#e5e5e2` with paper cards `#f2f2f2` and near-black ink `#0a0a0a`. Dark canvas is `#0d0d0d`. Pill-shaped controls (radius 99px) and 24px cards are the main silhouette of the original demo.

## Size

Measured with esbuild minify + Node `zlib.gzipSync` level 9 (`npm run build`, see `out/size.json`):

| File | Minified | Gzip |
| --- | ---: | ---: |
| `out/talmo.min.js` | 10.68 KB | 3.83 KB |
| `out/talmo.min.css` | 32.09 KB | 7.10 KB |
| **Total** | **42.77 KB** | **10.93 KB** |

## Scripts

```bash
npm run build   # minify into out/ and print min + gzip sizes
npm test        # unit tests, build, Chromium smoke check
npm run demo    # build the GitHub Pages tree and serve it
```

CI (`.github/workflows/ci.yml`) runs the same tests on every push. Pages (`.github/workflows/pages.yml`) rebuilds the demo and deploys it to GitHub Pages.

## Gaps versus the Talmo template

The public product is a complete React + Vite + GSAP app. This kit does **not** reproduce:

- Drag-and-drop sessions that snap to 15 minutes and push followers, with Undo
- Agenda / month calendar / add-event form
- Kanban board (To start, Drawing, For review, Signed off)
- File wall, versions, and uploads with Undo
- Capacity grid of hours per person per day, reports + CSV, settings, sign-in
- Compact density, GSAP motion, and the “Studio” title flourish
- Official Urbanist file from the demo (Google Fonts is used instead)

Tokens, typography, radii, shadows, and the component set were measured from https://demo.codeandchill.store/talmo/ and the product page at https://codeandchill.store/templates/talmo. The paid source zip was not used.

## Credits

Visual language inspired by **Talmo** by [Code and Chill](https://codeandchill.store/templates/talmo). CSS, JS, and the Northfield demo data in this repository are original. Talmo, “Halden & Moor”, and the Code and Chill template remain their authors’ copyright. This repo is not a substitute for buying the template if you need the full app.

## License

MIT — see [LICENSE](./LICENSE).
