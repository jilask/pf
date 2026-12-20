# UX & Visual QA Sweep — `jilask/pf`

- **Audit date:** 2026-12-20
- **Branch:** `chore/ux-visual-qa-sweep` (branched from `dev` at `6e8c907`)
- **Scope:** Report only — no source files modified. Only `docs/ux-visual-qa-report.md` is committed.
- **Screenshots directory (outside repo):** `/home/mintu/pf-ux-qa/` (41 PNGs + `metrics.json`, headless Google Chrome `159.0.8154.112`, plain static server `http://127.0.0.1:8770`). *(Note: automated capture did not trigger game-over screens for the 3 arcade games, `arcade-gradient-start.png` re-captured `Token Stacker`, and `lightbox-video-open-prompt-1440x900.png` fired before `windswept`'s lightbox finished opening; those states are noted where relevant.)*
- **Evidence legend:**
  - **OBSERVED** — directly visible in a captured screenshot or measured via DOM/CDP.
  - **LIKELY** — expert UX judgment about how a first-time visitor would interpret or react to what was observed (not real user testing).

---

## 1. Executive Summary — Top 5 Hurts for First-Time Visitors

1. **Desktop landing is dominated by clipped "AI Doomsday" meme widgets (`home-1440x900.png`, `home-1280x720.png`)** — *OBSERVED + LIKELY:* Half the screen shows horizontally sliced `skynet_awakening_core` rows and `"Hotter than your ex's temper"`, drowning out the owner's actual offer and looking unprofessional to small fashion-brand prospects.
2. **Tablet portrait (`768x1024`) home layout is functionally broken (`home-768x1024.png`)** — *OBSERVED:* Desktop grid kicks in at `768px`, giving `PROCESS MONITOR` ~60% of the screen while crushing `#portfolio-window` into a tiny bottom-left box showing only `# A|`.
3. **Contact page displays a literal `[PHONE_NUMBER]` placeholder and dead `#` link (`pane-contact.png`, `pane-contact-390x844.png`)** — *OBSERVED + LIKELY:* A visible unfinished placeholder on the contact screen immediately kills trust for a cold-email lead ready to reach out.
4. **Fashion case studies don't explain before/after or the owner's contribution (`lightbox-jacket-input-1440x900.png`, `lightbox-jacket-output-1440x900.png`)** — *OBSERVED + LIKELY:* Non-technical buyers see `"Input reference"` and a raw Gemini sparkle watermark on the diner photo with 60% empty metadata space beside it — leaving them guessing which image is real vs AI and what they're actually paying for.
5. **No visible path to the work or contact inside the main `About` pane, plus no browser Back support (`home-1440x900.png`, `home-390x844.png`, `metrics.json`)** — *OBSERVED + LIKELY:* Prospects must decode `ls gallery/` and `contact --info` in a separate window, and hitting the browser Back button after browsing panes leaves the site completely instead of going back a view.

---

## 2. Persona Walkthrough Table

| Task | **A. Maria** (Non-tech clothing founder, iPhone `390x844`, ~30s) | **B. Dev** (Technical hiring manager, desktop `1440x900`, ~2m) | **C. Skeptic** (Proof-focused lead, `1440x900` / `390x844`) |
| --- | --- | --- | --- |
| **1. Five-second test** (first screen, no scroll/click) | **Struggle** (0 taps; `home-390x844.png`). Sees `AliJ A. Shaikh - AI Engineer`, `Chiba, Japan`, and `Stable Diffusion / ComfyUI / custom AI workflows`. **Cannot infer:** fashion/e-commerce focus, sample results, or whether this is relevant to a clothing brand. | **Pass** (0 taps; `home-1440x900.png`). Immediately gets terminal-WM aesthetic, name, `AI Engineer`, ComfyUI/Stable Diffusion focus, and shell nav — though left/center meme panes compete for attention. | **Struggle** (0 taps; `home-1440x900.png`, `home-390x844.png`). Sees claims (`practical business applications`, `Production-grade`) with zero proof visible and goofy `AI Doomsday` jokes on desktop. |
| **2. Find an example of the work** | **Struggle** (2 taps; `home-390x844.png` → `gallery-390x844.png` → `lightbox-jacket-input-1440x900.png`). Must scroll nav chips slightly or notice `ls gallery/` at the bottom of the screen; nothing labels it "View Work". (Direct `?category=fashion` link bypasses this.) | **Pass** (1–2 clicks; `home-1440x900.png` → `pane-projects.png` or `gallery-1440x900.png`). Recognizes `ls -la projects/` and `ls gallery/` immediately — though `projects/` cards have zero screenshots or repo links. | **Struggle** (2 clicks; `pane-projects.png` → `gallery-1440x900.png`). `projects/` shows solid purple icon boxes and unlinked metrics (`1000+ images/day`, `500+ devs`); real visual proof lives only in `ls gallery/`. |
| **3. Understand a fashion case study** | **Struggle** (1–2 taps in lightbox; `lightbox-jacket-input-1440x900.png`, `lightbox-jacket-output-1440x900.png`, `lightbox-jacket-390x844.png`). Sub-nav thumbnails make browsing views 1–8 clear, **but** `"Input reference"` doesn't say `"Original photo"`, outputs don't say `"AI-generated"`, and the video sits at `#8` off-screen in the mobile strip. | **Struggle** (2 clicks; same shots). Likes the multi-view strip and video integration, but wonders what workflow/pipeline produced it — right-hand panel has 60% empty dead space and no prompt or process note. | **Fail** (`lightbox-jacket-output-1440x900.png`). Sees the Gemini sparkle watermark in the diner photo corner with zero explanation of garment fidelity checks, post-processing, or custom pipeline work. |
| **4. Understand how gallery is organized** | **Struggle** (`gallery-390x844.png`, `gallery-375x667.png`). Category buttons (`[ALL]`, `[FASHION]`, etc.) are big and thumb-friendly, **but** filters + sort + Guess Mode + tag strip consume almost the entire `375x667` viewport before the first card appears. | **Pass** (`gallery-1440x900.png`, `gallery-filter-fashion.png`, `gallery-empty-state.png`). Clear toolbar, active states, crisp empty-filter state (`ERR_404` + Clear Filters button). Notice `Load more` isn't shown (11 items < `pageSize` 12). | **Pass** (`gallery-1440x900.png`). Card badges clearly distinguish `FEATURED`, `8 VIEWS`, `VIDEO`, and category — though `Windswept` (`2026-09-21`) leads before the 3 fashion case studies. |
| **5. Understand the prompt panel** | **Fail** (`lightbox-video-closed-prompt-1440x900.png`). `"PROMPT LOGIC"`, `"GUESS THE PROMPT MODE"`, `"encrypted barrier"`, `"DECRYPT"`, and `"Guess Mode"` toggle read like hacker jargon with no explanation of *why* prompts are hidden or what they do. | **Pass** (`lightbox-video-closed-prompt-1440x900.png`). Gets the playful guess-mode gimmick immediately — though notes 10/11 gallery items (including all fashion case studies) have no prompt panel shown (`lightbox-image-1440x900.png`). | **Struggle** (`lightbox-image-1440x900.png`, `lightbox-video-closed-prompt-1440x900.png`). Seeing only 1 of 11 items with a prompt (and empty metadata space on the other 10) reads as unfinished. |
| **6. Contact the owner** | **Struggle** (2 taps; `home-390x844.png` → `pane-contact-390x844.png` → Email card). Plain `EMAIL:` line at top isn't clickable; `[PHONE_NUMBER]` sits right above `Email` card; no booking link or contact form. | **Struggle** (2 clicks; `pane-contact.png`). Spots `contact --info` right away, **but** `github.com/aler69` doesn't match repo/site handle `jilask`, and `[PHONE_NUMBER]` undermines polish. | **Fail** (`pane-contact.png`). `[PHONE_NUMBER]` placeholder + dead `#` link + mismatched GitHub handle + no response-time cue = hesitation to send a serious inquiry. |
| **7. Recover from mistakes** | **Struggle** (`metrics.json`, `lightbox-jacket-390x844.png`). `CLOSE [ESC]` works well on lightbox, **but** browser Back leaves the site completely (`url_after_nav.sameUrl: true`, no `popstate` handler), and tapping a window's red dot deletes that pane with no obvious restore! | **Struggle** (`metrics.json`). `Escape` reliably closes the lightbox and returns from arcade games to the arcade menu. Clicking the red close dot on `NAVIGATION - ZSH` sets `display: none` permanently until refresh (`red_dot_hides_nav: "none"`). | **Struggle** (`metrics.json`). Same Back-button and red-dot traps; no breadcrumb or "Reset layout" affordance when panes are closed/minimized. |

---

## 3. Findings

### Confusing (Likely to cause misunderstanding or abandonment)

- **C1 — "AI Doomsday" / "ex's temper" widgets dominate desktop landing**
  - *Viewport / Pane:* `1440x900`, `1280x720` — `#system-monitor`, `#system-metrics`
  - *Screenshots:* `home-1440x900.png`, `home-1280x720.png`
  - *Experience:* *OBSERVED* — Center column is filled with `skynet_awakening_core`, `human_obsolescence_simulator`, `ai_takeover_terminal (muahaha)`, `"Hotter than your ex's temper – meltdown imminent!"`, and `"Better finish that Netflix queue"`. *LIKELY* — Non-technical clients read this as juvenile or distracting from whether AliJ solves real business problems.
  - *Why:* Minimalist design / aesthetic-usability mismatch with target client.
  - *Fix (terminal-preserving):* Replace joke processes/metrics with calm, authentic portfolio telemetry (`gallery_items: 11`, `fashion_campaigns: 3`, `status: available`, `tz: JST`) while keeping the `htop` / sparkline aesthetic.
  - *Effort:* **S**

- **C2 — No fashion/e-commerce or LLM-automation offer or CTAs inside `About`**
  - *Viewport / Pane:* All viewports — `#portfolio-window` (`About`)
  - *Screenshots:* `home-1440x900.png`, `home-390x844.png`, `home-375x667.png`
  - *Experience:* *OBSERVED* — Bio mentions `Stable Diffusion`, `ComfyUI`, and `practical business applications` with zero mention of fashion, e-commerce, or LLM workflows, and no in-pane link/button to Gallery or Contact. *LIKELY* — Maria can't tell within 5–10 seconds if AliJ works with clothing brands.
  - *Why:* Plain language & recognition over recall.
  - *Fix (terminal-preserving):* Add a 1-line client positioning line plus two terminal-styled action chips right below `bio.md` (`[ ./view-gallery ]`, `[ ./contact ]`).
  - *Effort:* **S**

- **C3 — Fashion case studies lack clear "Before / After" & AI disclosure**
  - *Viewport / Pane:* `1440x900`, `390x844` — Gallery lightbox (`jacket-case-study`)
  - *Screenshots:* `lightbox-jacket-input-1440x900.png`, `lightbox-jacket-output-1440x900.png`, `lightbox-jacket-390x844.png`
  - *Experience:* *OBSERVED* — Original photo is labeled only `"Input reference"`; generated diner shot says `"Full-body diner editorial shot"` with a visible Gemini sparkle watermark and no note explaining the workflow or owner's contribution. *LIKELY* — Buyers aren't sure what is real vs AI or why they need a specialist.
  - *Why:* Transparency & plain language vs jargon.
  - *Fix (terminal-preserving):* Label view 1 `[ORIGINAL] Product photo (input)` and generated views `[AI OUTPUT] ...`, and add a compact `WORKFLOW:` block in the right metadata panel explaining brief → pipeline → QC.
  - *Effort:* **S**

- **C4 — Prompt panel & "Guess Mode" copy reads like hacker puzzle jargon**
  - *Viewport / Pane:* `1440x900`, mobile — Gallery toolbar & lightbox (`windswept`)
  - *Screenshots:* `gallery-1440x900.png`, `gallery-375x667.png`, `lightbox-video-closed-prompt-1440x900.png`
  - *Experience:* *OBSERVED* — Controls use `PROMPT LOGIC`, `GUESS THE PROMPT MODE`, `"Prompt hidden behind encrypted barrier"`, `REVEAL PROMPT // [DECRYPT]`, and `Guess Mode` toggle (ON by default!). *LIKELY* — Non-technical visitors don't understand why the text is locked or what "decrypt" means.
  - *Why:* Plain language vs jargon; surprising default state (hiding prompts by default adds an unnecessary click).
  - *Fix (terminal-preserving):* Default `Guess Mode` OFF (or label `Hide prompts`), rename `REVEAL PROMPT // [DECRYPT]` → `[Show prompt]`, and add a 1-line muted subtitle (`"AI instructions used to generate this clip"`).
  - *Effort:* **S**

- **C5 — Browser Back button leaves the site completely**
  - *Viewport / Pane:* All viewports — Global navigation
  - *Evidence:* `metrics.json` (`url_after_nav.sameUrl: true`, zero `popstate`/`hashchange` handlers in `script.js`).
  - *Experience:* *OBSERVED* — Switching panes (`about` → `contact`) never updates the URL or pushes history state. *LIKELY* — Visitors pressing Back expecting to return to the previous pane or close the lightbox get booted back to their email client.
  - *Why:* Match between system and real-world expectations.
  - *Fix (terminal-preserving):* Sync active section/lightbox with URL hash or `history.pushState` + `popstate` (and keep `Escape` closing the lightbox).
  - *Effort:* **M**

- **C6 — AI Core widget scolds visitors clicking through nav sections**
  - *Viewport / Pane:* `1440x900` — `#ascii-viz`
  - *Screenshots:* `pane-skills.png`, `pane-experience.png`, `pane-achievements.png`, `pane-contact.png`
  - *Experience:* *OBSERVED* — Normal clicking across 3–4 tabs in a few seconds triggers `"Whoa, slow down! You're clicking way too fast for me!"` with an annoyed pixel face. *LIKELY* — Distracts visitors reading content and feels mildly passive-aggressive when exploring quickly.
  - *Why:* Minimalist design & tone consistency.
  - *Fix (terminal-preserving):* Trigger that message only from rapid direct clicks on the ASCII pet itself, not from normal section navigation.
  - *Effort:* **S**

- **C7 — Mobile gallery controls push cards almost entirely below the fold at `375x667`**
  - *Viewport / Pane:* `375x667` — `/gallery/`
  - *Screenshots:* `gallery-375x667.png`
  - *Experience:* *OBSERVED* — Category buttons (2×2 + full-width `[ALL]`), Sort dropdown, Guess Mode toggle, and Tags bar fill ~90% of `667px`, leaving only the top edge of card thumbnails visible. *LIKELY* — First-time mobile prospects think the page is mostly controls before seeing a single fashion photo.
  - *Why:* Visual hierarchy & mobile ergonomics.
  - *Fix (terminal-preserving):* Put category chips in one compact scrollable row (like the mobile nav!) and tuck Sort / Guess Mode / Tags behind a `[FILTERS +]` toggle on `<768px`.
  - *Effort:* **M**

- **C8 — Unexplained terminal workspace buttons (`1 2 3 4 5`) & fake system telemetry**
  - *Viewport / Pane:* All viewports — `#waybar`
  - *Screenshots:* `home-1440x900.png`, `home-390x844.png`, `arcade-menu-1440x900.png`
  - *Experience:* *OBSERVED* — Buttons `1–5` have no visible labels or tooltips; `CPU`/`RAM`/`WiFi`/`100%` fluctuate randomly on desktop. *LIKELY* — Visitors either ignore `2–5` (never finding the Gallery or Arcade) or wonder why `CPU` jumps to `59%`. *(Also note: `WS4` currently renders the exact same view as `WS3` on `/pf/dev/`.)*
  - *Why:* Recognition over recall; visibility of system status.
  - *Fix (terminal-preserving):* Add short `title` tooltips (and subtle labels on desktop, e.g., `1:home`, `2:focus`, `3:gallery`) and keep status bar metrics calm/labeled `demo`.
  - *Effort:* **S**

---

### Broken (Clear visual or functional defects)

- **B1 — Tablet portrait (`768x1024`) home layout is severely broken**
  - *Viewport / Pane:* `768x1024` — `/`
  - *Screenshot:* `home-768x1024.png`
  - *Experience:* *OBSERVED* — Desktop grid triggers at `768px`: `PROCESS MONITOR` grabs ~60% of the screen, `#portfolio-window` collapses into a tiny bottom-left box showing only `# A|`, giant empty black voids flank the grid, and green window dots collide with `VISUALIZATION // SYST...` and `USER@SYSTEM: ~/PORTFO...`.
  - *Why:* Missing tablet breakpoint (stacked mobile layout ends at `767.98px`).
  - *Fix (terminal-preserving):* Raise the stacked single-column breakpoint from `767.98px` to `1023.98px` (or define a clean 2-column tablet grid giving `#portfolio-window` full top width).
  - *Effort:* **S**

- **B2 — Red window-control dot deletes `NAVIGATION - ZSH` / any pane with no recovery**
  - *Viewport / Pane:* Desktop (`>=768px`) — All `.window-pane` headers
  - *Evidence:* `script.js:2647-2653`, `metrics.json` (`red_dot_hides_nav: "none"`), `state-nav-hover.png` (dot lights up with glowing orange hover ring!).
  - *Experience:* *OBSERVED* — Clicking the red dot permanently hides the pane (`display: none`) with zero undo or restore button; hiding `NAVIGATION - ZSH` strands the visitor until hard refresh.
  - *Why:* User control & freedom; misleading affordance.
  - *Fix (terminal-preserving):* Make the window-control dots purely decorative on essential panes (`#nav-terminal`, `#portfolio-window`) or add a `restore layout` button/shortcut in the waybar.
  - *Effort:* **S**

- **B3 — Literal `[PHONE_NUMBER]` placeholder & dead `#` link on Contact page**
  - *Viewport / Pane:* All viewports — Contact pane
  - *Screenshots:* `pane-contact.png`, `pane-contact-390x844.png`
  - *Experience:* *OBSERVED* — Both plain-text `PHONE: [PHONE_NUMBER]` and the clickable Phone card (`href="#"`) expose an unfinished placeholder.
  - *Why:* Trust & basic completeness (audit blocker B1).
  - *Fix (terminal-preserving):* Replace with a real number + `tel:` link, or remove the phone field and Phone card entirely.
  - *Effort:* **S**

- **B4 — `PROCESS MONITOR` overflows horizontally & `NEURAL METRICS` overflows vertically on desktop**
  - *Viewport / Pane:* `1440x900`, `1280x720` — `#system-monitor`, `#system-metrics`
  - *Screenshots:* `home-1440x900.png`, `home-1280x720.png`; `metrics.json` (`monSW: 469 > monCW: 348/318`, `metSH: 644 > metCH: 386/296`).
  - *Experience:* *OBSERVED* — Process names (`human_obsolescence_simul...`), header counts (`153 Plo`), and progress bars clip horizontally; `NEURAL METRICS` hides half its cards behind a bright green scrollbar; at `1280x720` the green dot touches `P` in `PROCESS MONITOR`.
  - *Why:* Fixed-width ASCII progress bars (`50` chars) and unwrapped text inside narrow grid columns.
  - *Fix (terminal-preserving):* Use CSS percentage bars instead of 50-char ASCII strings, shorten header/process labels, add `min-width: 0` + `overflow-wrap`, and trim metrics to fit cleanly without scrolling.
  - *Effort:* **S**

- **B5 — Arcade waybar title hard-clips mid-word `(Works`**
  - *Viewport / Pane:* `1440x900` — `#waybar` (Workspace 5 Arcade)
  - *Screenshots:* `arcade-menu-1440x900.png`, `arcade-snake-start.png`, `arcade-stacker-start.png`
  - *Experience:* *OBSERVED* — Title reads `AliJ A. Shaikh - Retro Terminal Arcade (Works` with a hard cut and no ellipsis.
  - *Why:* Waybar `.window-title` container overflows without shorter text or `text-overflow: ellipsis`.
  - *Fix (terminal-preserving):* Shorten title to `Retro Terminal Arcade` (matching `About - AliJ A. Shaikh` length) and apply `text-overflow: ellipsis`.
  - *Effort:* **S**

- **B6 — Gallery thumbnails crop heads off portrait fashion photos on tablet/narrow cards**
  - *Viewport / Pane:* `768x1024`, `375x667` — `/gallery/`
  - *Screenshots:* `gallery-768x1024.png`, `gallery-375x667.png`
  - *Experience:* *OBSERVED* — `object-fit: cover` inside a landscape `4:3` box chops off the model's head in `Amber Wrap Dress` and `Emerald Statement Jumpsuit` on `768x1024` (and clips tops on `375x667`).
  - *Why:* Missing `object-position: top center` or matched aspect ratio (`aspect-ratio: 4/5` or `object-fit: contain` for garments).
  - *Fix (terminal-preserving):* Set `object-position: top center` (or `object-fit: contain` with dark card background for `.is-case-study` fashion cards) so garments and faces are never decapitated.
  - *Effort:* **S**

- **B7 — Lazy-loaded gallery thumbnails render as solid black boxes on initial paint**
  - *Viewport / Pane:* `1440x900` — `/gallery/`
  - *Screenshots:* `gallery-1440x900.png`, `lightbox-video-open-prompt-1440x900.png`
  - *Experience:* *OBSERVED* — Multiple above-the-fold cards show completely empty black rectangles (even while `state-gallery-card-hover.png` shows the same cards loaded properly seconds later).
  - *Why:* `loading="lazy"` + `skeleton-loading` dark background without visible pulse/shimmer or `loading="eager"` for the first 4 visible cards.
  - *Fix (terminal-preserving):* Load the first 4 visible cards eagerly (`loading="eager"` / `fetchpriority="high"`) and add a subtle terminal-green loading shimmer until `onload` fires.
  - *Effort:* **S**

---

### Polish (Noticeable quality improvements)

- **P1 — Empty right-hand metadata panel on 10/11 gallery items in lightbox**
  - *Viewport / Pane:* `1440x900` — Lightbox (`dragon-sheet`, `jacket-case-study`)
  - *Screenshots:* `lightbox-image-1440x900.png`, `lightbox-jacket-input-1440x900.png`
  - *Experience:* *OBSERVED* — Right panel is 60–75% blank dark space because `[TODO]` prompts are hidden and no description/brief exists.
  - *Fix (terminal-preserving):* Add a concise `BRIEF / OUTCOME` block + `[Contact about similar work]` link in the metadata panel for every item (even when prompt is omitted).
  - *Effort:* **M**

- **P2 — `Projects` grid has 4 cards in 3 columns (orphan card) and solid purple placeholder banners**
  - *Viewport / Pane:* `1440x900` — `pane-projects.png`
  - *Experience:* *OBSERVED* — Fourth card (`Flutter Applications`) sits alone with two empty grid slots beside it; all 4 cards have flat solid purple icon rectangles instead of real thumbnails; `ls -la` lists `sb_art69_brand/` while the card says `AI Content Creation`; `comfyui_custom_nodes/` vs `comfyui_nodes/README.md`; zero links to gallery case studies or repos.
  - *Fix (terminal-preserving):* Use a `2×2` grid on desktop, link `AI Fashion Pipeline` directly to `/gallery/?category=fashion`, align folder/command names, and replace flat purple boxes with real preview thumbnails where available.
  - *Effort:* **M**

- **P3 — Top `EMAIL:` readout is not clickable, GitHub handle mismatch, LinkedIn URL wraps**
  - *Viewport / Pane:* `1440x900`, `390x844` — Contact pane
  - *Screenshots:* `pane-contact.png`, `pane-contact-390x844.png`
  - *Experience:* *OBSERVED* — `EMAIL: jilask70@gmail.com` is plain text; GitHub card points to `github.com/aler69` (not `jilask`); LinkedIn value wraps onto 2 lines (`…-shaikh-` / `1311a3211`); no booking link, form, or response-time cue.
  - *Fix (terminal-preserving):* Make top email a `mailto:` link + copy button, shorten LinkedIn display text to `in/alij-shaikh`, confirm/switch GitHub handle to `jilask`, and add `"Replies within 24h (JST)"`.
  - *Effort:* **S**

- **P4 — Mobile lightbox prev/next arrows overlap jacket sleeves & header truncates heavily**
  - *Viewport / Pane:* `390x844` — Lightbox (`jacket-case-study`)
  - *Screenshot:* `lightbox-jacket-390x844.png`
  - *Experience:* *OBSERVED* — Circular `<` and `>` arrows sit directly on top of the jacket edges; header reads `CASE STUDY // …` `[8/8]`; view strip only shows `#7` partially and `#8`.
  - *Fix (terminal-preserving):* Move mobile `<`/`>` buttons into a compact bar below the media (or beside the caption), shorten mobile header to `[8/8]`, and add a subtle scroll-fade hint on the view strip.
  - *Effort:* **S**

- **P5 — Lightbox header duplicates item counter & truncates title on desktop**
  - *Viewport / Pane:* `1440x900` — Lightbox (`jacket-case-study`)
  - *Screenshots:* `lightbox-jacket-input-1440x900.png`, `lightbox-jacket-output-1440x900.png`
  - *Experience:* *OBSERVED* — Header shows `CASE STUDY // DINER DENIM — AI FASHION CAMPAIGN // [1…` right beside `[1/8]`.
  - *Fix (terminal-preserving):* Drop the redundant `// [1/8]` suffix inside the title string since the `[1/8]` badge already sits beside it.
  - *Effort:* **S**

- **P6 — Micro-sized text (`7px`–`8px`) inside `NEURAL METRICS` & `9px` tags/badges**
  - *Viewport / Pane:* `1440x900` — `#system-metrics`, gallery cards
  - *Evidence:* `metrics.json` (`metric-note: 7px`, `clock-caption: 8px`, `gallery-tag: 9px`, `badge-fashion: 9px`).
  - *Experience:* *OBSERVED* — All contrast ratios pass WCAG AA (`4.81:1` to `15.49:1`!), **but** `7px–8px` monospace text is physically hard to read on desktop/laptop displays.
  - *Fix (terminal-preserving):* Enforce a minimum `10px–11px` floor for captions and metadata labels (raising `metric-note` & `clock-caption` to `10px`).
  - *Effort:* **S**

- **P7 — `Token Stacker` start card truncates description mid-sentence**
  - *Viewport / Pane:* `1440x900` — Workspace 5 Arcade (`Token Stacker`)
  - *Screenshot:* `arcade-stacker-start.png`
  - *Experience:* *OBSERVED* — `"Adjust temperature to.."` is clipped at the end of the intro card description.
  - *Fix (terminal-preserving):* Tighten copy by 2–3 words or remove fixed truncation/height on the intro card.
  - *Effort:* **S**

---

### Nits

- **N1 — Date wraps awkwardly onto two lines on `Windswept` card** (`gallery-1440x900.png`, `gallery-390x844.png`): `2026-09-` / `21`. Fix: add `white-space: nowrap; flex-shrink: 0;` to `.gallery-date` (**S**).
- **N2 — Project detail top bar shows internal slug `Project: ai-fashion`** (`pane-project-detail.png`) and `#terminal-prompt` stays `ls -la projects/` instead of `cat ai_fashion_pipeline/README.md`. Fix: display `project.detailTitle` and update `#typed-command` (**S**).
- **N3 — `Total experience: 3+ years` vs actual 5.5+ yrs** (`pane-achievements.png`, `pane-experience.png`): roles run June 2021 – Present. Fix: update to `5+` (**S**).
- **N4 — Typewriter cursor border flickers mid-heading on initial load** (`home-1440x900.png`, `home-390x844.png`, `home-428x926.png`): purple right border flashes across `# About Me`. Fix: shorten/remove typewriter border animation on initial `about` load (**S**).
- **N5 — Gallery `Load more` pagination unreachable at 11 items** (`metrics.json`: `loadMoreBtn: false`, `pageSize = 12`). Fix: verify when item #13 is added (no change needed today).
- **N6 — `gallery-768x1024.png` shows thin stray green bar on left edge** (appears to be pane/scrollbar edge next to `#portfolio-window`). Fix: resolve cleanly alongside **B1** tablet breakpoint (**S**).

---

## 4. Jargon Glossary (Non-Technical Visitor Translation)

Every term below was observed in the live UI / `data/*.json` on this branch:

| Site term | Where shown | Plain-language alternative |
| --- | --- | --- |
| `cat about.md` / `cat skills.json \| jq .` | Nav / terminal prompt | Add subtle hint or tooltip: `About` / `Skills` |
| `ls -la projects/` / `ls gallery/` | Nav / terminal prompt | `Projects` / `Gallery` |
| `contact --info` | Nav / terminal prompt | `Contact` |
| `Input reference` | Fashion case study view #1 | `Original product photo (before AI)` |
| `Full-body diner editorial shot` | Fashion case study view #2 | `AI-generated campaign shot` |
| `PROMPT LOGIC:` | Lightbox prompt panel | `AI instructions used` |
| `Negative Prompt:` | Lightbox prompt panel (`script.js:2203`) | `What to avoid` |
| `GUESS THE PROMPT MODE` / `Guess Mode` | Gallery toolbar / lightbox | `Hide prompts` (default off) |
| `REVEAL PROMPT // [DECRYPT]` | Lightbox prompt panel | `Show AI instructions` |
| `> Behind the image / Full details` | Lightbox prompt toggle | `Read full instructions` |
| `ComfyUI` / `Custom ComfyUI nodes` | About / Skills / Projects | `Custom AI image workflows` |
| `Stable Diffusion` / `Flux 3.0 video` / `Nano Banana 2 Lite` / `ChatGPT Image 2.0` / `Gemini Omni Video 1.1 Flash` | About / Gallery tags / cards | Group under `"AI image & video tools"` (keep specific names as subtle tags) |
| `LoRA` / `control frameworks` | Experience / Skills | `Custom brand/style training` / `pose & layout guidance` |
| `Brand-safe AI image generation` | About / Achievements | `On-brand, commercial-ready AI visuals` |
| `AI DOOMSDAY METRICS` / `TIME TO AGI` | Desktop landing widgets | Replace with portfolio/availability metrics |
| `AGENT: 0x7701 // COHERENCE` | Workspace 5 Arcade | Fine to keep as intentional game flavor (it's hidden in WS5) |

---

## 5. Works Well

Areas inspected with **no defects found** (preserve these!):
- **Color contrast (WCAG AA):** Every sampled text element passed 4.5:1 (`4.81:1` minimum on `.gallery-category-badge.fashion` up to `15.49:1` on titles/nav/clock — `metrics.json`). Dark background + neon green/orange/cyan stays legible without harsh scanline interference.
- **Zero horizontal page overflow** at all 6 tested widths (`1440`, `1280`, `768`, `428`, `390`, `375`) on both `/` and `/gallery/` (`metrics.json`).
- **Mobile first screen (`390x844`, `428x926`, `375x667`):** After PR #36, `#portfolio-window` opens first with name, `AI Engineer`, location, bio, and compact `>=44px` horizontally scrollable nav chips; status bar has zero clipping down to `375px`; hidden arcade never leaks.
- **Mobile gallery badges:** After PR #39, full `FASHION / COMMERCIAL` and `VIDEO / MOTION` badges wrap cleanly with zero clipping on `375`, `390`, and `428px`.
- **Keyboard focus styling (`styles.css:2744-2766`):** Crisp `2px solid var(--accent-cyan)` `:focus-visible` outlines are defined across workspace buttons, nav items, contact links, gallery filters, cards, and lightbox buttons.
- **Escape key behavior:** Consistently closes the gallery lightbox (`metrics.json`: `escape_closes_lightbox: true`) and exits active arcade games back to the menu (`AFTER ESC: alij@portfolio:~/arcade$ ls -la arcade/`).
- **Empty-filter state (`gallery-empty-state.png`):** Clear feedback with active filter summary and one-click `CLEAR FILTERS // SHOW ALL ITEMS` recovery button.
- **Case-study sub-navigation strip (`lightbox-jacket-input-1440x900.png`):** Numbered thumbnails with active highlight make stepping through all 8 views fast and intuitive.
- **Hidden Workspace 5 Arcade (`arcade-menu-1440x900.png`, `arcade-menu-390x844.png`, `arcade-snake-start.png`):** Well-crafted Easter egg that looks great on both desktop and mobile (including touch D-pad on mobile and clean game HUDs).
- **Zero runtime console errors** across the entire 40-screenshot sweep (`metrics.json`: `console_errors: []`).

---

## 6. Questions Only Real People Can Answer

Test these with **3–5 non-technical people** (ideally small clothing-brand owners or marketers) watching silently while they think aloud:

1. **Five-second desktop & mobile test:** Show the first screen for 5 seconds, hide it, and ask: *"What does this person sell, and would you hire them for your clothing brand's photos?"*
2. **Terminal charm vs friction:** *"Does the retro computer/hacker look make you more curious, indifferent, or less likely to trust this person with a paid project?"*
3. **Find & judge proof (think-aloud):** Hand them the phone with `https://jilask.github.io/pf/` (no `?category=fashion`) and ask: *"Show me the best example of their work for a fashion brand."* Time how long it takes and note if they tap `ls gallery/` or `ls -la projects/` first.
4. **Before/after comprehension:** Open the *Diner Denim* case study and ask: *"Which photo is the real one, which one did AI make, and what did the freelancer actually do?"*
5. **Watermark reaction:** Point to the sparkle icon in the corner of the diner shot — *"Did you notice that? Does it bother you?"*
6. **Contact confidence:** Ask them to imagine they're ready to hire AliJ for a $1,500 pilot shoot and talk through sending the first message from the site — what hesitation pops up (no form, no pricing/scope hint, JST timezone, GitHub/LinkedIn check)?
7. **Navigation mistake recovery:** Ask them to look at a case study, close it, switch to Experience, and then go back to what they were just looking at — watch whether they reach for `Escape`, `CLOSE`, the nav bar, or the browser Back button.
