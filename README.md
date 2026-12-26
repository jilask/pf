# Portfolio — AliJ A. Shaikh

A terminal-style, tiling-window-manager portfolio for an AI Engineer, built with vanilla HTML, CSS, and JavaScript.

**Live site:** [https://jilask.github.io/pf/](https://jilask.github.io/pf/)

---

## Screenshots

![Desktop landing screen showing a dark terminal-style tiling window manager layout with portfolio overview data, animated status display, zsh-style navigation, and About Me section](docs/screenshots/desktop-landing.webp)

![AI Art and Motion Gallery view with the Fashion category filter active, showing featured fashion case study cards with multi-view and video badges](docs/screenshots/gallery-fashion.webp)

---

## Highlights

- **Terminal-style desktop UI** with keyboard-accessible tab navigation, shell-style section links (`cat about.md`, `ls gallery/`, `contact --info`), and focus management.
- **Interactive gallery** with category and tag filtering, featured-first sorting, collapsible mobile filters, and shareable deep links such as `/gallery/?category=fashion` and `/gallery/#gallery/jacket-case-study`.
- **Case-study lightbox** supporting multi-view images and web-optimized video playback, keyboard navigation, and clear `ORIGINAL PHOTO` vs `AI-GENERATED` labeling.
- **Browser history support** so Back and Forward navigate cleanly between panes and gallery items without leaving the site, preserving query strings and focus state.
- **Data-driven content** loaded dynamically from `data/*.json` so profile text, experience, projects, achievements, and gallery items can be updated without editing markup.
- **Responsive layout** adapted for phones, tablets, and desktops, with the owner's intro and navigation prioritized on small screens.
- **Accessibility & reduced motion** support, including semantic controls, `aria-live` announcements, and `prefers-reduced-motion` handling.
- **Dev-only content pipeline** for preparing web-ready WebP images, H.264/AAC MP4 videos, posters, and validated gallery entries (see [Adding a Shoot](#adding-a-shoot)).

---

## Tech Stack & Architecture

- **Frontend:** Vanilla HTML5, CSS3, and ES6+ JavaScript — no runtime framework or bundler.
- **Entry points:** `index.html` and `gallery/index.html` (kept in parity by `npm run check:gallery`).
- **Fonts:** [Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono), [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono), and [Fira Code](https://fonts.google.com/specimen/Fira+Code).
- **Local tooling:** [Vite](https://vitejs.dev/) is used only for local development and build verification, alongside [ESLint](https://eslint.org/) and `sharp` (dev-only).
- **Deployment:** GitHub Actions deploys static files directly to GitHub Pages (`.github/workflows/deploy-main.yml` publishes `main` to the site root with `.nojekyll`; `.github/workflows/deploy-dev.yml` publishes `dev` to `/dev/`).
- **PR checks (`.github/workflows/pr-checks.yml`):** Every pull request into `dev` or `main` runs:
  1. `npm run lint` — ESLint checks
  2. `npm run check:gallery` — `gallery/index.html` parity check
  3. `npm run check:content` — `data/*.json` schema, asset path, placeholder, and media size budget checks
  4. `npm run build` — Vite production build verification

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher (v20 is used in CI) and `npm`
- `ffmpeg` and `ffprobe` on `PATH` (only required when processing videos with `npm run add-shoot`)

### Setup

```bash
git clone https://github.com/jilask/pf.git
cd pf
npm ci
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Available Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the local Vite development server with HMR. |
| `npm run build` | Run the Vite build check and output to `dist/`. |
| `npm run preview` | Preview the built `dist/` output locally. |
| `npm run lint` | Run ESLint across the repository. |
| `npm run check:gallery` | Verify `gallery/index.html` stays in sync with `index.html`. |
| `npm run check:content` | Validate `data/*.json`, asset paths, placeholders, and media size budgets. |
| `npm run add-shoot -- <dir>` | Prepare a source shoot folder and append a validated entry to `data/gallery.json`. |

---

## Adding a Shoot

`add-shoot` and `check:content` are **dev-only** Node scripts. The live site deploys raw static files and never imports them or `sharp`.

### Source Folder Convention

Keep raw source folders **outside** the repository (for example `~/pf-shoots/<slug>/`):

```text
~/pf-shoots/
  denim-jeans-fit/          # kebab-case ASCII slug (^[a-z0-9]+(-[a-z0-9]+)*$)
    input.png               # optional: original product photo (jpg|png|webp)
    out-01.png              # AI outputs; numeric order = display order
    out-02.png
    video.mp4               # optional (or video-01.mp4, video-02.mp4)
    meta.json
```

### `meta.json` Fields

- **Required:** `title`, `tool`, `tags` (non-empty array of strings), `date` (`YYYY-MM-DD`), `category` (`"fashion"` | `"character"` | `"video"` | `"landscape"`).
- **Conditional:** `audio` (`"keep"` | `"strip"`) — **required if any video has an audio track** (no default, so music licensing is always an explicit decision).
- **Optional:** `featured` (boolean), `workflow` (string), `prompt` (string), `captions` (map from file stem to caption string), `cover` (file stem for case-study `coverThumb`), `thumbPosition` (CSS `object-position`), `posterAt` (seconds for video poster extraction; defaults to 15% of duration).

Example `meta.json`:

```json
{
  "title": "Denim Jeans — Studio Fit",
  "category": "fashion",
  "tool": "Nano Banana 2 Lite",
  "tags": ["Fashion", "Denim", "Editorial"],
  "date": "2026-12-26",
  "featured": false,
  "audio": "strip",
  "cover": "out-01",
  "captions": {
    "input": "Original product photo (before AI)",
    "out-01": "Full-length studio shot",
    "out-02": "Close-up fabric detail"
  },
  "workflow": "Cleaned flatlay and generated editorial variations."
}
```

### Commands

```bash
# Preview generated files and gallery.json entry without writing anything
npm run add-shoot -- ~/pf-shoots/denim-jeans-fit --dry-run

# Process assets into assets/gallery/ and append to data/gallery.json
npm run add-shoot -- ~/pf-shoots/denim-jeans-fit

# Overwrite an existing entry and its generated assets
npm run add-shoot -- ~/pf-shoots/denim-jeans-fit --replace

# Validate data/*.json, asset paths, placeholders, and size budgets
npm run check:content
```

- **Case studies** (2+ media items) write to `assets/gallery/<category>/<slug>/` with `<slug>-cover-thumb.webp`, labeling `input` as `"role": "original"` and all other items as `"role": "ai"`.
- **Single items** write flat to `assets/gallery/<category>/` as `<slug>-thumb.webp` + `<slug>-full.webp`, or `<slug>.mp4` + `<slug>-poster.webp`.
- **Budgets checked:** thumbnails ≤ `150 KB`, full images ≤ `800 KB`, videos ≤ `12 MB`.

---

## Project Structure

```text
.
├── index.html                    # Main entry point
├── gallery/
│   └── index.html                # Direct gallery entry point (uses <base href="../">)
├── styles.css                    # Layout, theme, responsive rules, and motion styles
├── script.js                     # Navigation, history routing, gallery, and lightbox logic
├── render.js                     # Section and card HTML renderers
├── icons.js                      # Inline SVG icon helper
├── data/                         # JSON content files (profile, experience, projects, gallery)
├── assets/                       # Optimized images, videos, posters, and icons
├── scripts/                      # Dev-only validation and media-prep CLI scripts
│   ├── add-shoot.js
│   ├── check-content.js
│   ├── check-gallery-sync.js
│   └── content-budget-exceptions.json
├── docs/
│   └── screenshots/              # README preview screenshots
├── .github/workflows/            # PR checks and GitHub Pages deploy workflows
├── vite.config.js                # Local dev server and build-check configuration
└── eslint.config.js              # ESLint configuration
```

---

## License

- **Source code & layout template:** Licensed under the MIT License.
- **Personal content & media (`assets/`, `data/`, `content/`):** All Rights Reserved by AliJ A. Shaikh — not covered by the MIT License.

See [LICENSE](LICENSE) for full terms.
