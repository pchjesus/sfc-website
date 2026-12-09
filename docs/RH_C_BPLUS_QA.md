# RH-C B+ — Studio table and chart editing (issue #35)

2026-12-09 KST. Branch `feature/rh-c-studio-bplus`, main base
`b361d5884e34e4628d6ebb09b8caa452c9a9feb7`, stacked on `fix/reader-table-mobile-wrap`
(Reader table wrapping fix, one commit) so the two apply in order. Candidate
commit: branch HEAD (local only, not pushed).
Feature-only work for [issue #35](https://github.com/pchjesus/sfc-website/issues/35).
No main merge, Pages deployment, production database/account/Storage change or
real-report publication is authorized or was performed. All fixtures are synthetic.

## What changed

The article body text stays the only source: pipe tables and
`:::metrics` / `:::bars` / `:::note` / `:::formula` blocks. RI JSON 0.1, the
database, `js/research-rich.js`, `css/research-rich.css` and the renderer limits
(8 columns, 60 rows, 8 metrics, 16 bars, 140-character titles, 50,000-character
body) are unchanged. No dependency or framework was added.

- **Table grid.** Rows and columns insert and delete at any position, relative
  to the cell last focused (행: 위에 추가 / 아래에 추가 / 삭제, 열: 왼쪽에 추가 /
  오른쪽에 추가 / 삭제). Tab and Shift+Tab move between cells, Enter and the
  up/down arrows move by row, left/right arrows move only from the edge of the
  cell text. Tab on the last cell adds a row when that row has content and
  otherwise leaves the grid, so focus is never trapped. Ctrl/Cmd+Enter applies.
  Header and row numbers stay visible while a long grid scrolls.
- **Paste.** A clipboard with tabs or line breaks (spreadsheet copy), or
  consistent comma-separated lines with optional quoted cells, fills from the
  focused cell and grows the grid. A clipboard that would exceed the limits, or
  that carries a line break inside a cell, changes nothing and says why with the
  pasted size and the limit. Overwriting already-typed cells asks first.
  Single-cell text is left to the browser.
- **Chart and key figures.** Items add, delete and move up or down. A bar value
  that is not a unitless number is explained in the same cell as it is typed
  (`12.5%` → keep `12.5`, put `%` in the title or description; thousands commas;
  typographic minus). Title length shows as `n/140`. Metrics and bars convert
  into each other with their data; other type changes ask before clearing typed
  input.
- **Live preview.** While the input is valid the dialog draws that one element
  with `SFC_RESEARCH_RICH.render` inside the same class context as the Studio
  preview. While it is not, the preview area lists which cell needs what.
- **Discoverability.** With the caret inside a table or chart the toolbar button
  reads `이 표 편집` / `이 비교 그래프 편집`. The dialog states where a new
  element will land (`본문 N행 「…」 바로 아래`) or which lines are being edited.
  In the Studio preview, a rendered element and a keyboard-reachable button list
  above the body open the matching editor; after apply the preview redraws and
  focus returns to the same button. `이 요소 삭제` removes only that element
  after confirmation.
- **Safety.** Cancel, Escape, switching element and switching type ask before
  dropping typed input. A browser-forced close of the dialog (second Escape
  without interaction) reopens it with the input and focus intact. Page unload
  is guarded while the dialog holds unapplied input. Apply and delete still pass
  the context/base/busy guard and go through the existing `commit`, so article
  undo/redo, autosave, device recovery, conflict hold and character count behave
  as before. In-dialog structural changes and pastes have their own `되돌리기`.
- **Placement.** A caret in the middle of a sentence now inserts after that
  line, and a caret inside an existing element inserts after it, with a blank
  line on both sides. Previously the sentence or the element was split.
- **Range fix.** `components()` now mirrors the renderer's table boundary. A
  line starting with `|` but not ending with `|` directly under a table was
  included in the editable range and would have been dropped on apply.

Files: `js/research-editor.js`, `js/cms-admin.js` (preview links, redraw after
apply, unload guard), `css/cms.css`, `admin.html` (cache versions, preview button
slot, one hint sentence), `tests/research-editor-unit.mjs`,
`tests/research-editor-bplus-browser-check.py`, `.github/workflows/quality.yml`,
generated `preview/studio-review/index.html` and
`preview/developer-studio-demo.html` (both written by
`scripts/build-studio-workspace.mjs`).

## Acceptance criteria

| Criterion | Evidence |
|---|---|
| Table of at least 3×4 created, edited and previewed without directives | B+ browser 1, 5, 8, 9 |
| Chart with mixed positive/negative values, at least four items | B+ browser 2, 9 |
| Invalid input, cancel and leaving lose no data | B+ browser 2, 7, 8, 10, 11; unit paste/limit cases |
| Reader and Studio preview match | B+ browser 3 (dialog = Studio preview = public Reader markup, equal computed styles) |
| 360/390/768/1440px | B+ browser 12, 13; existing RH-B/C dialog case |
| Keyboard | B+ browser 4, 9 |
| Reduced motion | B+ browser 13 (no animation, no transition in the dialog) |
| Existing regression | table below |
| No real report, account or data | synthetic strings only; network-isolated mock |

## Tests

Baseline was taken on the base commit before any edit, with Playwright 1.51 and
its bundled Chromium 134, the versions pinned in `quality.yml`.

| Suite | Baseline | After |
|---|---|---|
| `npm test` | PASS (45 PASS/OK lines) | PASS (46) |
| `tests/research-editor-unit.mjs` | 1 group (6 assertion lines) | 2 groups (86 assertion lines) |
| `browser-check.py` | 63 | 63 |
| `integrated-check.py` | 11 | 11 |
| `people-recruitment-check.py` | 13 | 13 |
| `v29-structured-studio-check.py` | 12 | 12 |
| `research-harness-browser-check.py` | PASS | PASS |
| `research-editor-browser-check.py` | 12 | 12 (file unchanged) |
| `research-editor-bplus-browser-check.py` | — | **13 new** |
| `research-public-browser-check.py` | 8 | 8 |
| `research-generality-browser-check.py` | 6 | 6 |
| `nav-ux-browser-check.py` | PASS | PASS |
| `nav-calm-browser-check.py` | PASS | PASS |
| Counted mock browser scenarios | 125 | 138 |

No existing assertion was changed or removed. The existing RH-B/C browser test
passes byte-for-byte unchanged against the new dialog. `tests/static-check.mjs`
is unchanged. `git diff --check` is clean.

The 13 B+ scenarios: (1) 3×4 table by buttons and cells at a stated position,
(2) signed four-item chart with pasted columns, in-cell unit advice, reorder and
undo, (3) dialog preview = Studio preview = public Reader, (4) edit from the
Studio preview by click and keyboard, (5) caret-aware toolbar button and
mid-table row/column edits, (6) replace and delete with article undo/redo,
(7) cancel, repeated Escape, type/element switch and unload, (8) spreadsheet and
quoted CSV paste with over-limit and multiline refusal, (9) keyboard-only table
and chart, (10) apply during an in-flight save, unload guard and autosave,
(11) save conflict then device recovery after reload, (12) 8×60 table at 360px,
(13) four widths, 44px targets and reduced motion.

Largest table (8×60, 488 inputs): the per-keystroke handler measured a 0.9 ms
median and 3.1 ms maximum in local Chromium; lab figure only.

**Run conditions.** The local machine was on battery with the lid closed and
entered macOS maintenance sleep about once a minute during the "after" runs
(`pmset -g log`; a keep-awake assertion does not override a closed lid). A run
that was asleep across a wall-clock wait failed at the exact second of the next
wake. This cut `browser-check.py` in three of four runs (18:31-18:40 at the
queued-autosave wait, 19:56-20:00 at an archive animation wait, 20:02-20:03 at
a publish click) and the new B+ test in two of five (19:23-19:38 and
19:51:09-19:51:27, both at the 10 s autosave wait). Runs not cut by sleep passed
in full with no code change in between: `browser-check.py` 63 in 97 s
(19:21-19:22), B+ 13 in 8-11 s (18:40, 19:52, 20:00). In the 19:56 run
`npm test` and the ten other browser suites passed consecutively
(20:00:16-20:01:51). Every suite above therefore has a complete pass on the
final code.

**Uninterrupted run after stacking.** Once the lid was opened the whole set was
run in one sequence on the stacked branch (this change on top of the Reader
table wrapping fix), 20:51:40-20:53:27 KST, 107 s, no sleep in between:
`npm test` PASS (46), `browser-check.py` 63, `integrated-check.py` 11,
`people-recruitment-check.py` 13, `v29-structured-studio-check.py` 13,
`research-harness-browser-check.py` PASS, `research-editor-browser-check.py` 12,
`research-editor-bplus-browser-check.py` 13, `research-public-browser-check.py`
8, `research-table-wrap-browser-check.py` 4 (added by the table fix),
`research-generality-browser-check.py` 6, `nav-ux` and `nav-calm` PASS.
`browser-check.py` was also run three times side by side on untouched main and
on main with both patches applied: 63 of 63 in all six runs.

## NOT RUN

- Live Supabase Auth/JWT/RLS/Storage, real accounts, real conflict between two
  administrators. All saves and conflicts above are the in-memory mock.
- Real report content, original PDF comparison, publication.
- Physical phones and tablets, touch keyboards, Korean IME composition on a
  real device. IME handling is by code path only (`isComposing` is ignored for
  cell navigation); Playwright inserts Korean text without composition events.
- Real clipboard from Excel, Google Sheets, Numbers or Hancom Office. Tests
  dispatch a synthetic `paste` event with the text those apps are documented to
  produce (tab-separated, CRLF, quoted multiline cells).
- Safari and Firefox. Chromium only, as in CI.
- Screen reader pass, 200% zoom, full WCAG audit.
- GitHub Actions on this branch (not pushed).

## Known limitations

- One line of comma-separated text is pasted as ordinary text, not split. A
  single column of numbers that all carry thousands commas is kept as one
  column; other consistent comma lines are read as CSV. A wrong guess is
  reversible with `되돌리기`.
- Pasted bar values keep their original spelling. `12.5%` or `1,200` is flagged
  in the cell and must be corrected by hand; nothing is converted silently.
- A cell cannot hold a line break (the stored table row is one line). Such a
  paste is refused whole.
- Empty table rows are written as empty rows, with a notice and a one-click
  removal. Chart or metric items with no name, value and description are not
  written; the dialog says so before apply.
- In-dialog `되돌리기` covers structural changes and pastes (30 steps), not
  individual keystrokes, and asks first when later typing would also revert.
- Limit buttons use `aria-disabled` and stay clickable so they can explain the
  limit. Playwright treats them as disabled; the test clicks them with `force`.
- The dialog's unapplied input is not stored in the device recovery snapshot.
  Leaving the page is guarded by the browser prompt only. Session revocation
  still clears it by design.
- Selecting an element type by keyboard relies on the native `<select>`; the
  keyboard-only test sets that one value through the select API because arrow
  keys on a closed select behave differently on macOS and Linux Chromium.
- The Studio preview maps rendered elements to source by order within each
  type. When the body has a block the renderer rejects in a way that changes
  the count, that type is not clickable there and is edited from the body.
- The old `.rich-editor-dialog` / `.rich-editor-grid` rules remain in
  `css/research-rich.css` unused, because that file is shared with the public
  site and was left untouched. `.rich-editor-validation` is still in use.

## User path

Studio → Research kind → place the caret → **표·지표·그래프 편집** (or
**이 표 편집** when the caret is inside one) → type or paste → check the preview
in the same dialog → **본문에 적용** → 미리보기 → 임시저장. From the Studio
preview, press a rendered table or chart, or its button above the body.

## Rollback

Revert the candidate commit and rebuild with `npm run build:workspace`. No data
format, database or stored content changed, so articles written with the new
dialog remain valid for the previous one.
