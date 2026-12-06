# Design — seanlindsay.dev

Product context (users, purpose, principles) lives in `PRODUCT.md`. This file covers the visual system as built in `index.html`, `styles.css` and `site.js`. Plain HTML, CSS and JS: no framework, no build step.

## Layout

- One page, one centered column (`--col: 38rem`, 1.5rem side padding). Order: bio → selected work → pipeline → Education and Leadership → footer.
- The first screen is for the recruiter on a phone: name, Resume / GitHub / Email links, then the bio. Two motions live there, and text never waits on either: on load, a short crimson rule (3rem × 2px) draws under the name in 0.35s and stays; then the signature moment (below) plays once on the word "Sculpty".
- Project entries are full-width link rows divided by hairlines: title with an arrow, a one-line description, then meta. No cards.
- Doc pages (`/alloyd`, `/nightcrew`, `/deslop`, `/shush`, `/blueprint-forge`) are separate. They share `docs.css`, whose tokens mirror `styles.css`, and the theme toggle in `theme.js`. They use the same h2 as the home page and link back with relative URLs. The repo-launch skill's `doc-page-template.html` produces new ones in this format.

## Type

- **Bricolage Grotesque only**, a Google Fonts variable font (opsz 12–96, wght 300–800). Weight and optical size carry the hierarchy, not extra families.
- Name: clamp(2.75rem, 9vw, 4.25rem), wght 750, opsz 96, tight tracking.
- h2: 1.6rem, wght 700, opsz 60.
- Body: 1.125rem, line-height 1.65. The first bio paragraph runs larger, at 1.3rem.
- Meta and dates: 0.9rem in `--soft`.

## Color

Dark by default, with a light toggle in the footer. The choice is saved in `localStorage` and applied before first paint. All colors are OKLCH tokens on `:root` and `[data-theme="light"]`.

| Token | Dark | Light | Use |
|---|---|---|---|
| `--bg` | 0.17 0.006 260 | 0.985 0.002 260 | page |
| `--ink` | 0.94 0.005 260 | 0.21 0.01 260 | body text |
| `--soft` | 0.76 0.01 260 | 0.45 0.012 260 | secondary text |
| `--hair` | 0.29 0.008 260 | 0.89 0.006 260 | rules, empty tracks |
| `--raise` | 0.21 0.007 260 | 0.955 0.004 260 | inputs, previews |
| `--red` | 0.66 0.2 15 | 0.52 0.2 15 | links, focus ring, active stage |
| `--red-fill` | 0.5 0.19 15 | same | fills under white text |
| `--amber` | 0.8 0.13 80 | 0.52 0.12 70 | failure states |
| `--blue` | 0.68 0.13 250 | 0.5 0.14 250 | ChatGPT meter in the alloyd preview |

Rules:
- Crimson covers 10% of the surface or less, and it never marks an error. Failures use amber.
- The Sculpty preview is always dark, with a blue accent, because it mirrors the app. It uses fixed hex values rather than theme tokens.

Contrast was measured on 2026-12-04 (OKLCH→sRGB, WCAG 2 ratio), and every text pair passes AA:
- Dark: ink/bg 16.0, soft/bg 8.9, red/bg 5.6, red/raise 5.2, amber/raise 9.4, white/red-fill 6.7.
- Light: ink/bg 17.0, soft/bg 7.1, red/bg 5.9, red/raise 5.4, amber/raise 5.0 (the lowest pair), white/red-fill 6.7.
- Sculpty preview: the lowest pair is 7.1.

## Interaction and motion

- **Links:** a 1px underline at rest. On hover or focus a 2px underline draws left to right over it (two background layers, so it can animate). Doc pages share this through docs.css.
- **Work rows:** on hover or focus, a crimson hairline sweeps along the top border, the title turns crimson, and the arrow moves 6px (↗ moves up and right).
- **Ask an AI:** each provider link ends in a crimson ↗ that moves up and right on hover. The underline stops before the arrow.
- **Scroll reveals (home only):** each section below the fold fades up 12px once as it enters the viewport; the Selected work rows follow 60ms apart. site.js adds the hidden state, so visitors without JS see everything. Sections whose top is in the upper 90% of the viewport at load, and visits with a #hash, skip the reveal; a section with only a sliver showing at the bottom still reveals.
- **Signature moment (home only):** once per browser session (sessionStorage), when "Sculpty" in the bio is fully in view and the name rule has finished, a crimson caret appears and blinks beside the word while its tag shows pulsing dots (thinking, ~1.6s), then selects the word, types a small crimson "✓ live on the App Store" note one character at a time, and leaves (5.8s in all). A "nightcrew" tag rides in the left margin, level with the caret, with a tick to the column edge; its dots turn to ✓ once the note is typed; when the margin is too narrow for it (phones), there's no tag. The note stays as a link to the listing, with the accessible name "Verified: Sculpty is live on the App Store" so it isn't heard as a duplicate of the Sculpty link. site.js inserts the note at load, hidden until its turn, so the bio never reflows mid-read. Later loads in the session, reduced motion and print show the note in place with no caret; without JS there's no note. Caret, selection and tag are `aria-hidden`, and the Sculpty hover preview is suppressed while the caret runs.
- **Forced colors and print:** background-layer underlines disappear in Windows High Contrast and in print, so both get a plain `text-decoration` underline instead. Print also shows every section, revealed or not.
- **Pipeline:** a scripted run through Spec → Plan → Build → Verify → PR. Verify fails once (amber) and sends the work back to Build, then passes. The log has a fixed min-height so the page doesn't shift during a run. A footnote says it's a demo. There's no live AI.
- **Hover previews** (alloyd, nightcrew, Sculpty):
  - Small looping demos in one fixed-position panel.
  - They open on mouse hover or keyboard focus, and close on leave, blur, Escape or scroll.
  - Desktop only: `(hover: none)` hides them, and phones get plain links.
- **Footer:**
  - Philadelphia time, refreshed every 15s.
  - A build hash read from the GitHub API at runtime. It fails silently if the unauthenticated rate limit (60 requests an hour per IP) is hit.
- **Reduced motion:** the CSS drops every animation and transition, and site.js skips the reveals and the caret. The name rule shows already drawn and the ✓ note shows in place. The pipeline prints all lines at once, and each preview renders its finished frame with no timers.

## Avoid

- A terminal look, 3D/WebGL, violet/chartreuse/sky-blue accents, and card grids.
- Hero metrics, and anything animated that blocks the first-screen skim.
- `innerHTML` with visitor input. A hook enforces this: the pipeline log builds its lines as DOM nodes, and the static preview templates are marked `xss-ok`.
