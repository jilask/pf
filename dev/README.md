# 🖥️ Retro Tiling WM Portfolio

An interactive, cyberpunk-inspired developer portfolio styled like an **Arch Linux Tiling Window Manager** (Waybar + Hyprland aesthetic). Designed for **AliJ A. Shaikh** — AI Engineer.


---

## 🌟 Overview & Key Features

This portfolio reimagines a traditional personal website into a fully functional retro Linux desktop environment inside the browser.

- **📊 Top Waybar Status Line**: Displays workspace switches (1–5), live system clock/date, and real-time simulated system telemetry (CPU %, RAM consumption, WiFi status, Battery level).
- **🪟 Tiling Window Manager Layout**:
  - **ASCII Visualization (`SYSTEM-01`)**: Live animated ASCII face expression box.
  - **Process Monitor (`KERNEL CORE`)**: `htop`-inspired real-time process monitor with CPU/Memory usage bars.
  - **Main Terminal (`USER@SYSTEM: ~/portfolio`)**: Interactive prompt (`alij@portfolio:~/portfolio$`) rendering dynamic portfolio sections with smooth typewriter effects.
  - **Navigation Terminal (`zsh`)**: Quick shell command links (`cat about.md`, `cat skills.json`, `cat experience.log`, `cat achievements.txt`, `ls -la projects/`, `contact --info`).
  - **Neural Metrics (`LINK-STATUS`)**: Live sparkline telemetry and neural link network status graphs.
- **🎨 Retro Terminal Aesthetics**: CRT/Linux terminal aesthetic using monospaced fonts (`Share Tech Mono`, `JetBrains Mono`, `Fira Code`), neon accents, glowing scrollbars, and tiling window controls.

---

## 🛠️ Tech Stack

- **Core**: HTML5, CSS3, JavaScript (ES6+ Vanilla OOP)
- **Typography**: Google Fonts ([Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono), [JetBrains Mono](https://fonts.google.com/specimen/JetBrains+Mono), [Fira Code](https://fonts.google.com/specimen/Fira+Code))
- **Build & Tooling**: [Vite](https://vitejs.dev/), [ESLint](https://eslint.org/)

---

## 🚀 Quick Start & Local Development

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- `npm` (comes bundled with Node.js)

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/jilask/pf.git
   cd pf
   ```

2. **Install dependencies** (optional for dev tools):
   ```bash
   npm install
   ```

3. **Start the local development server**:
   ```bash
   npm run dev
   ```

4. **Open in browser**:
   Navigate to `http://localhost:5173` (or the URL printed in your terminal).

---

## 📜 Available NPM Scripts

In the project directory, you can run:

| Command | Action |
|---|---|
| `npm run dev` | Runs the app in development mode using Vite with HMR. |
| `npm run build` | Bundles and optimizes the app for production in the `dist/` directory. |
| `npm run preview` | Runs a local web server to preview the production build. |
| `npm run lint` | Runs ESLint to inspect code for syntax and style issues. |
| `npm run check:gallery` | Verifies `gallery/index.html` stays in sync with `index.html`. |
| `npm run check:content` | Validates `data/*.json`, referenced asset paths, placeholders, and media size budgets. |
| `npm run add-shoot -- <dir>` | Converts a source shoot folder into web-ready assets and appends a `data/gallery.json` entry. |

---

## 📸 Adding a Shoot (Dev-Only Content Pipeline)

The portfolio deploys raw static files to GitHub Pages. `add-shoot` and `check:content` are **dev-only** Node scripts — the live site never imports them or `sharp`.

### Prerequisites

- **Node.js** (v18+ recommended) and `npm install` (installs `sharp` as a devDependency)
- **`ffmpeg` and `ffprobe`** installed on `PATH` (required only when processing videos with `add-shoot`)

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

- **Required:**
  - `title` (non-empty string)
  - `tool` (non-empty string)
  - `tags` (non-empty array of strings)
  - `date` (`YYYY-MM-DD`)
  - `category` (`"fashion"` | `"character"` | `"video"` | `"landscape"`)
- **Conditional:**
  - `audio` (`"keep"` | `"strip"`) — **REQUIRED if any video file has an audio track** (no default, so music licensing is always an explicit decision).
- **Optional:**
  - `featured` (boolean)
  - `workflow` (string)
  - `prompt` (string)
  - `captions` (object mapping file stem to caption, e.g. `{"out-01": "Front view"}`)
  - `cover` (file stem used for `coverThumb` on case studies; defaults to the first output)
  - `thumbPosition` (CSS `object-position`, e.g. `"center 20%"`)
  - `posterAt` (seconds into video for poster extraction; defaults to 15% of duration)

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
# Preview outputs and JSON entry without writing anything
npm run add-shoot -- ~/pf-shoots/denim-jeans-fit --dry-run

# Process images/videos into assets/gallery/ and append to data/gallery.json
npm run add-shoot -- ~/pf-shoots/denim-jeans-fit

# Overwrite an existing entry and its generated assets
npm run add-shoot -- ~/pf-shoots/denim-jeans-fit --replace

# Validate data/*.json, asset paths, placeholders, and size budgets
npm run check:content
```

- **Case studies** (2+ media items) write to `assets/gallery/<category>/<slug>/` with `<slug>-cover-thumb.webp`, marking `input` as `"role": "original"` and all other items as `"role": "ai"`.
- **Single items** write flat to `assets/gallery/<category>/` as `<slug>-thumb.webp` + `<slug>-full.webp`, or `<slug>.mp4` + `<slug>-poster.webp`.
- **Budgets flagged:** thumbnails > `150 KB`, full images > `800 KB`, videos > `12 MB`.

---

## 📦 Build & Deployment

### Build for Production

```bash
npm run build
```

This compiles all assets into the `dist/` directory.

### Deployment Options

- **GitHub Pages**: Deploy static root files or configure GitHub Actions to deploy the `dist/` folder on `main` branch push.
- **Vercel / Netlify / Cloudflare Pages**: Connect the repository and set the build command to `npm run build` and publish directory to `dist`.

---

## 🗺️ Roadmap & Future Enhancements

- [ ] **Interactive CLI Input**: Full command-line interface parsing arbitrary user commands (`help`, `clear`, `sudo`, `fetch`).
- [ ] **Theme Engine**: Support for popular Linux color schemes (Nord, Gruvbox, Dracula, Tokyo Night, Solarized Dark).
- [ ] **Tiling Window Physics**: Interactive drag-and-drop window resizing and floating/tiling toggles.
- [ ] **Live GitHub API Integration**: Auto-populate project cards directly from GitHub repositories.
- [ ] **Audio FX**: Toggleable key click sounds and terminal bell chime.

---

## 📄 License

- **Source code & layout template:** Distributed under the MIT License.
- **Personal content & media (`assets/`, `data/`, `content/`):** All Rights Reserved by AliJ A. Shaikh — not covered by the MIT License.

See [LICENSE](LICENSE) for full terms.
