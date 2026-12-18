---
kind: reference
reader: developer
description: The Compass look: colour tokens, the Inter typeface, shapes and the shared components.
covers: design/
---

# Compass brand and design guidelines

**System:** Chalk & Obsidian, version 1.0 (December 2026).
**Covers:** the Compass app on Mac, iPad and iPhone, Compass's web pages (student, guide, guardian, admin), the pages the Compass server serves itself (the math diagnostic, the Tests page), and every first-party learning app.

The files are in [`compass/design/`](../../design/): `tokens.css` (every colour, typeface and shape), `compass-ui.css` (shared components for plain HTML apps) and the Inter typeface with its licence. A screen should feel like a quiet, well-lit desk: room to breathe, crisp ink, nothing that competes with the work, and colour only where it means something.

## 1. Principles

1. **Quiet first, the work always.** The learning task is the only hero on a screen. The side menu, the bar and card borders stay quiet, so nothing competes with a math problem, a spelling word or a passage.
2. **Monochrome structure, colour for meaning.** Text, surfaces and the main buttons are white, soft greys and deep obsidian ink (`#141518`). Colour appears only to say something: progress, mastery, focus, a gentle correction, or which subject this is.
3. **Calm and tactile.** A control confirms a press at once (a clear focus ring, a 1 px pressed-paper dip on buttons and answer tiles), with no cartoon depth, bounce or distracting animation.
4. **Respect each subject's own layout.** Shared parts (typeface, colours, buttons, progress bars, end screens) are the same everywhere; a subject's own layout (vertical arithmetic, handwriting paper and its ruled lines, a reading passage beside its questions) stays as it is.
5. **Accessible by default.** Every text colour on its background reads at 4.5:1 or more (WCAG 2.1 AA), every tap target is at least 44 by 44 px, numbers line up (`tabular-nums`), and every transition respects `prefers-reduced-motion`.

## 2. Theme: light for students, light or dark for adults

- **Student screens and learning apps** are light only (`color-scheme: light`): the Compass app's student screens and all five first-party apps.
- **Adult screens** follow the device's light or dark setting, or the adult's own choice: the admin console, Review (guide and guardian pages), the Compass app's guide, parent and adult screens, and Sigma Read's admin pages.
- **One attribute switches it.** Components read `--c-*` custom properties, never a colour of their own. `tokens.css` is light with no attribute; `data-adaptive-theme` on `<html>` makes a page follow the device; with it, `data-theme="light"` or `data-theme="dark"` is an adult's choice. Turning dark on for students later is adding the attribute, with no change to any component.
- **Native backgrounds match `--c-bg`** for the device's setting (`#ffffff` light, `#131417` dark) in the Mac window and the iPad and iPhone app views. On a device set to dark, the window behind a student's light screen is dark until the page draws.

## 3. Colour tokens

### 3.1 Surfaces and borders

Borders are quiet: 1 px, low-contrast lines that separate without boxing the content in.

| Token | Light | Dark | Use |
| :--- | :--- | :--- | :--- |
| `--c-bg` | `#ffffff` | `#131417` | The main working surface |
| `--c-page` | `#f7f8fa` | `#0e0f12` | The page behind cards, hover tint, finished cards |
| `--c-surface` | `#ffffff` | `#1b1d22` | Cards, panels and dialogs |
| `--c-quiet` | `#f5f6f8` | `#181a1f` | The 72 px side menu and the 48 px bar while a subject runs |
| `--c-quiet-line` | `#eceef2` | `#262932` | The line beside the side menu or under the bar |
| `--c-line` | `#eceef2` | `#262932` | The 1 px border of cards and containers |
| `--c-line-hover` | `#d6dae2` | `#383d4a` | A card's border on hover; secondary buttons and answer tiles |
| `--c-line-strong` | `#c6cbd5` | `#464c5c` | Text fields and other stronger edges |
| `--c-track` | `#eff1f5` | `#242730` | Progress bar tracks, segmented controls |
| `--c-paper` | `#fcfbf8` | `#181a1f` | Warm paper for writing and reading (handwriting, reading test prep, the lined paper beside an app) |

### 3.2 Ink (every pair at least 4.5:1)

| Token | Light | Dark | On `--c-bg` | Use |
| :--- | :--- | :--- | :--- | :--- |
| `--c-ink` | `#141518` | `#f2f4f7` | 18.3:1 / 16.7:1 | Headings, body text, values |
| `--c-muted` | `#5c606a` | `#9ca2b0` | 6.3:1 / 7.2:1 | Secondary labels, section labels ("Pick a subject"), XP targets |
| `--c-faint` | `#6b707c` | `#868d9c` | 5.0:1 / 5.5:1 | Captions, footnotes, times |
| `--c-quiet-ink` | `#525660` | `#a4aab8` | 6.8:1 / 7.5:1 | Text and icons in the side menu and the bar |

### 3.3 Actions and signals

| Token | Light | Dark | Use |
| :--- | :--- | :--- | :--- |
| `--c-accent` | `#141518` | `#f2f4f7` | The primary button's fill (obsidian) |
| `--c-accent-hover` | `#2a2d34` | `#d8dce4` | The primary button on hover |
| `--c-accent-ink` | `#ffffff` | `#111216` | Text on the primary button |
| `--c-accent-soft` | `#f0f2f5` | `#252831` | The current menu item, a selected tile |
| `--c-focus` | `#2563eb` | `#7ba6ff` | The keyboard focus ring, a focused text field, links |
| `--c-good` | `#15803d` | `#4ade80` | Right answers, mastered, ticks |
| `--c-good-bar` | `#22c55e` | `#22c55e` | The daily goal bar's fill on Today; mastery squares |
| `--c-good-soft` | `#eaf7ef` | `#12291b` | Behind a right answer or a tick |
| `--c-warn` | `#92540a` | `#f5c542` | A gentle notice |
| `--c-warn-soft` | `#fef6e4` | `#2b230f` | Behind a notice |
| `--c-miss` | `#b44318` | `#fb923c` | A calm miss or retry, a spelling correction; never alarm red for an ordinary mistake |
| `--c-miss-soft` | `#fdf2ec` | `#2f1d13` | Behind a miss |
| `--c-danger` | `#c62828` | `#f87171` | Destructive adult actions only (deleting a record) |
| `--c-mark` | `#fef0b8` | `#554718` | Highlighted evidence in a passage |

`tokens.css` also carries `--c-shadow`, `--c-shadow-strong` (for dialogs and floating menus only, never a card), and `--c-tint` and `--c-initial` (how strongly a person's colour shows in their avatar).

### 3.4 Subject colours (bars and small dots only)

A subject colour goes on its progress bar, its chart bands and small dots, never on a whole card.

| Subject | Token | Colour |
| :--- | :--- | :--- |
| Math | `--c-sub-math` | `#2563eb` |
| Reading | `--c-sub-reading` | `#6d4aff` |
| Spelling and vocabulary | `--c-sub-spell` | `#c2416b` |
| Handwriting and writing | `--c-sub-writing` | `#0f766e` |
| Science | `--c-sub-science` | `#2f855a` |
| Social studies | `--c-sub-social` | `#c97a20` |

## 4. Type

- **The interface typeface (`--c-font-ui`, `--c-font-display`):** Inter, under the SIL Open Font License 1.1, carried as one Latin variable `woff2` (weights 400 to 700, about 30 KB) so screens look the same offline. It falls back to `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", system-ui, sans-serif`. Compass's own screens (the shell and the adults' web pages) set `font-size-adjust: 0.46`, so Inter takes the room the old typeface took at the same sizes; Inter at full size read too large to the owner ("Quiet the design", 7 Dec 2026). Every page that loads the tokens also turns off iPadOS text autosizing (`text-size-adjust: 100%`), which enlarged some paragraphs and not others.
- **The reading serif (`--c-font-reading`):** `"Iowan Old Style", "Charter", Georgia, Cambria, serif`, for long passages only (reading test prep, a reader mode), so a passage reads as print and stands apart from the controls around it.
- **Numbers line up:** `font-variant-numeric: tabular-nums` (the `.c-nums` class) on XP, scores, dates, timers, charts and math problems.

| Role | Size | Weight | Line height | Tracking |
| :--- | :--- | :--- | :--- | :--- |
| Page title (`h1`) | 26 to 38 px (38 on Compass's Today and Data, 32 on a screen 760 px or narrower) | 600 | 1.15 | -0.022em |
| Card or section title (`h2`) | 20 to 22 px | 600 | 1.25 | -0.015em |
| Section label ("Pick a subject") | 14 to 16 px | 600 | 1.35 | 0 |
| A student's prompt or a reading passage | 19 to 22 px | 400 to 500 | 1.55 to 1.7 | 0 |
| Adult body text | 15 to 16 px | 400 to 500 | 1.5 | 0 |
| Eyebrow, table header (`.c-eyebrow`) | 12 px, uppercase | 600 | 1.3 | +0.05em |
| Caption | 13 to 14 px | 500 | 1.4 | 0 |

## 5. Space, corners and depth

- **Spacing** on a 4 px grid: 4, 8, 12, 16, 20, 24, 32, 40, 48 px.
- **Corners:** cards and dialogs 16 px (`--c-radius-card`); text fields, answer tiles, keypad keys and menu items 10 px (`--c-radius-ctrl`); buttons, status pills and progress tracks fully round (`--c-radius-pill`).
- **Borders, not shadows.** Cards have a 1 px `--c-line` border and no shadow. Only the primary button has depth, a pressed-paper edge (`inset 0 -2px 0 rgba(255,255,255,0.09), 0 1px 2px rgba(0,0,0,0.08)`) that goes as it dips 1 px when pressed.
- **Motion:** small transitions of 110 to 180 ms. Anything that moves for more than feedback stops under `prefers-reduced-motion: reduce`.

## 6. Components (`compass-ui.css`)

1. **Buttons (`.c-btn`):** at least 44 px tall, fully round, 22 px either side, weight 600.
   - **Primary (`.c-btn-primary`):** obsidian (`--c-accent`) with white text (`--c-accent-ink`). One per screen or card.
   - **Secondary (`.c-btn`):** `--c-surface` with a 1 px `--c-line-hover` border.
   - **Quiet (`.c-btn-quiet`):** no fill, `--c-muted` text, `--c-quiet` on hover.
2. **Cards (`.c-card`):** `--c-surface`, a 1 px `--c-line` border, 16 px corners. A finished card (`data-state="done"`) sits on `--c-page` with the same border and a small green tick (`.c-check`: `--c-good` on `--c-good-soft`). Compass's Today shows a larger, solid tick before the subject's name (24 px, `--c-accent-ink` on `--c-good`) and greys the name, so a finished subject reads at a glance (owner, 7 Dec 2026). Never a dashed border, never a heavy 2 px border or a shadow on a card.
3. **Answer tiles (`.c-tile`):** a 1 px `--c-line-hover` border, 10 px corners, at least 48 px tall. `data-state="selected"`: an ink border and `--c-accent-soft`. After marking: `correct` (`--c-good-soft`) or `retry` (`--c-miss-soft`).
4. **Text fields (`.c-input`):** at least 48 px tall, a 1.5 px `--c-line-strong` border that turns `--c-focus` when focused.
5. **Progress bars:** 6 px inside a learning app (`.c-progress`, `--c-track` under `--c-accent` or `--c-good-bar`); 20 px for the daily goal on Today; 10 px for a subject card's bar.
6. **Feedback (`.c-banner.good`, `.miss`, `.warn`):** calm tinted strips, never a flash.
7. **The end screen (`.c-finished`):** one centred card, at most 560 px wide, a quiet green "Finished" eyebrow, a short summary with lined-up numbers, and no confetti unless the app's own celebration rule calls for it.
8. **Compass's own bar:** while a subject runs, the bar is exactly 48 px (`--c-bar-height`; the Mac and iPad hosts place the app below it), `--c-quiet` with a `--c-quiet-line` edge, and shows the subject, the current step and the X: no XP, counts or progress. An app opened by Compass never draws a second bar of its own.
9. **Congratulations on the student's Today (`celebrate.ts`):** every congratulations, whatever it is for (a finished grade, a good test score, or anything added later), is the same window: one plain centred card over Today with fireworks behind it, shown once on each device, and staying until the student taps or clicks anywhere in the window (never closing by itself: five seconds was too quick to read, the owner, 18 Dec 2026). Never a card or banner that stays on Today and greets the student again on every opening (the owner, 17 Dec 2026). Two in the same fortnight show one after the other. Adults keep the facts behind it on their own screens.

## 7. What each app keeps

The design unifies the shared parts without breaking what each subject needs:

- **Compass Today:** the "Pick a subject" label above the subject cards, with no other heading or instruction; quiet 1 px borders on the daily goal and the subject cards; every subject card the same size, finished or not.
- **Automath:** its layout exactly: the vertical problem with the operator on the left and a rule under it, the answer field with its inline ✓ or ✗, the voice switch, the 3 by 4 keypad, the progress line under it, and the Score, Accuracy and Time results with the review table. Only the type, numbers, borders, the obsidian Enter key and the feedback colours change.
- **Handwriting:** the warm `--c-paper` sheet, the letter-height ruled lines and the pen handling; the intro and summary cards, buttons and feedback take the shared look.
- **Reading test prep:** the passage beside its questions, the evidence highlight (`--c-mark`) and the serif passage; borders, buttons, answer tiles, the progress bar and feedback take the shared look.
- **Sigma Read:** the student pages take the tokens through its own stylesheet (light only, Inter, quiet borders, obsidian buttons, a green discussion bar); its admin pages follow the device, light or dark.
- **Spell:** uses `compass-ui.css` directly: one word at a time, a slim progress bar, a calm correction (the tricky letters underlined in `--c-miss` on `--c-miss-soft`) and the shared end screen.

## 8. Using it in an app

- **A new app:** `compass app init` copies the kit into the app's `ui/` folder; the template's `index.html` already links `ui/tokens.css` then `ui/compass-ui.css`.
- **An existing app:** copy `tokens.css`, `compass-ui.css` and `fonts/` from `compass/design/` (or from any Compass server's `/kit/ui/1/`) into the app, keeping `fonts/` beside `tokens.css`, and link both stylesheets before the app's own. A copied kit works offline and under a strict content security policy; a newer copy is a file swap.
- **A stylesheet built with Tailwind:** map the theme's colours and fonts to the tokens (for example `--color-ink: var(--c-ink)` and `--font-sans: var(--c-font-ui)` in an `@theme inline` block), so utility classes read the same tokens.

## 9. Checklist for every change

- [ ] No colour written into a component: `--c-*` tokens only.
- [ ] Every text colour on its background at 4.5:1 or more, captions and muted labels included.
- [ ] Card borders are 1 px `--c-line`; no heavy outlines or shadows on cards.
- [ ] Tap targets at least 44 by 44 px; numbers use `tabular-nums`.
- [ ] Student screens light only; adult screens checked in light and dark.
- [ ] No second bar inside an app Compass opens; Compass's 48 px bar untouched.
- [ ] Seen at the real screen sizes inside Compass (the test learner's Tests page opens any app on its own).
