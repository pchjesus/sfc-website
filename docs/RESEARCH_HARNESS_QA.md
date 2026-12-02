# Research Publishing Harness — execution and QA

2026-12-03 KST. Feature-only development; no main merge, Pages deployment,
production database/account/Storage changes or real-report publication authorized.
User supplied an RH-A–RH-F execution instruction. This supersedes historical
RH-A-only start gates for local feature development, not production approval.

## Starting evidence

- main: `9a15a1f` (documentation PR #29).
- Draft PR #27: OPEN, head `670903df26e69e736ebef14d6fd51d7f6a9b4dff`,
  branch `feature/research-harness-v3-pilot`, base main. Compared all 19 changed
  paths; existing rich renderer/RI additions were independently reviewed.
- Latest initial checks: quality 46918275829 and Preview QA 46918275583 failed
  static checks; quality browser also failed. API check metadata was readable;
  downloading detailed Actions logs was denied by the log-host network policy.
- Local initial `npm test` reproduced the over-limit body assertion failure.
  Its zero-block expectation contradicted source-preserving rendering. The test
  now asserts exact full raw preservation, not an empty or truncated result.
- Merged latest main documentation into the pilot branch only. No reset, force
  push or main write. No usable private report was attached: attachments contain
  only the execution instruction. All fixtures remain synthetic.

## RH-A — stabilized

- Parse errors retain the original source and full invalid blocks. Added line
  ranges, non-string input rejection and nested directive errors.
- Chart values reject nonfinite/unsafe/underflowed numbers; original decimal
  spelling/sign/trailing zeros remain visible. Sub-unit bars normalize correctly.
- Escaped pipes/backslashes survive table cells. Removed duplicate publication
  parsing; invalid research still blocks the publication review, not raw draft
  preservation. HTML is rendered as text, never evaluated.
- Actual Reader/Studio semantic DOM equality tested. Invalid publication leaves
  the exact editor input intact with no published mock write.
- Reproduced PDF Escape cleanup race in the existing integrated suite; close now
  clears frame/download resources synchronously and preserves focus return.
- PASS: npm test (static, motion, RI, rich, backup, generated workspace, library,
  SEO), existing 64+11+13+12 = **100 mock browser cases**, extended rich unit
  assertions and synthetic harness browser suite (responsive, decimal precision,
  XSS text, Reader/Studio equality, invalid publication). Browser fixture requests
  are local/network-isolated. `git diff --check` passed.
- Actual JWT/Auth/RLS/Storage/security assessment: **NOT RUN**, not inferred from
  mocks. No original PDF/content verification, physical devices or independent
  security reviewer: **NOT RUN**.

## Stage tracking

| Stage | Implementation | Validation | Dependency / review |
|---|---|---|---|
| RH-A | Stabilization complete | Local npm + 100 existing cases + harness PASS | Draft #27; main review gate remains |
| RH-B | Six-type conversion/evidence review implemented | Unit + import browser PASS | Stack on RH-A |
| RH-C | Local component creation/editing implemented | Unit + 10 RH-B/C browser cases PASS | Same BC Draft PR |
| RH-D | Reader/Archive/Home refinements implemented | npm + 8 public browser cases PASS | Stack on RH-B/C |
| RH-E | Six synthetic types evaluated; original source unavailable | 6 unit + 6 browser matrix cases PASS; real source NOT RUN | Stack on RH-D |
| RH-F | Pending | NOT RUN | No release authorization implied |

## RH-B / RH-C — conversion and component editing

RH-B keeps schema 0.1 and adds qualitative/mixed/sparse instructions alongside
company/industry/macro/general. Source vs AI suggestions, dates, units, missing
values, noncausal interpretation and optional components are explicit. Validation
warns about malformed rich source and insufficient unit/period/locator evidence;
it never fabricates missing metadata or declares source verification. Review
export/reimport retains all author input and AI issues, including invalid rich
blocks, for correction. Public content still requires the existing review gate.

RH-C adds a local semantic component dialog: table cells/rows/columns, metrics,
signed decimal bars, notes, quotes and plain-text formulas. Existing valid blocks
can be selected and edited; other article ranges remain intact. New insertion
retains any selected prose. Values containing delimiters roundtrip through escaping;
invalid numbers, oversized structures and stale editor contexts retain input and
show errors. Changes enter the existing body/undo/redo/draft/recovery/CAS pipeline.
The dialog is session-local: cancel discards its unapplied fields; only **본문에
적용** commits to the article. Line-range validation buttons focus the raw input
for malformed imported blocks. Unit/period/source descriptions are author-supplied
text, not independently fact-checked. Evidence remains working-review/local export,
not a new permanent DB column. No framework, dependency or migration was added.

PASS: npm/unit checks, six component type roundtrips and bounds, **10 RH-B/C mock
browser cases** covering create/edit/cancel, delimiters, exact decimal values,
undo/redo, 360/390/768/1440px dialog, draft save, local unsaved recovery, stale modal
rejection, publication guard and qualitative import/field selection. A browser test
initially used a stale button ID, then incorrectly treated a textarea's text node
as its current value; fixed the fixture selectors/value matcher, not application
criteria. The in-memory backend resets on reload, so recovery tests use a distinct
unsaved work ID rather than pretending mock rows persist remotely. Full existing
100-case regression is repeated in RH-F. Live services and real source NOT RUN.

User path: Studio → research kind → **표·지표·그래프 편집**. Choose an existing element
or insert at the cursor; enter data → 본문에 적용 → preview → save draft. Method and
limitations remain separate existing CMS fields. Unknown source facts stay blank
or in review issues, not invented numeric cards. All test materials are synthetic.

## RH-D — Reader, Archive and Home

The first public research now uses the approved Home featured photograph and
editorial card, linking directly to Reader; later reports use the existing list.
Empty/revoked content restores the original DEMO text/link and image. The image
is never replaced with an invented chart or report asset. For 1–5 public reports,
search/sort can be expanded on demand; active URL/search/filter/view state stays
visible. Catalog size, not filtered count, controls this behavior. Existing paging,
history and the larger archive remain intact. Method/limitation fields matching
an existing complete paragraph are not repeated in Reader/Studio; other fields
are retained. Long labels/values wrap; tables scroll inside their focusable region.
Optional PDF behavior from RH-A remains on demand, never an initial requirement.

PASS: npm test, **8 RH-D synthetic browser cases**, including 0/1/5/20 reports,
small/active query/history, featured-link and original-photo retention, duplicate
method/caveat suppression, no mandatory PDF, four widths, keyboard table scrolling,
200% desktop CSS zoom, and Home fallback on removal. No browser errors or mock
writes. Text-node comparisons distinguish layout-dependent innerText from retained
content; no application assertion was relaxed. Real browser zoom on physical
devices, external photo transfer and actual PDF byte handling remain NOT RUN.

## RH-E — research generality evaluation

Six entirely synthetic RI 0.1 packets cover company valuation, industry, macro,
qualitative argument, mixed evidence and sparse/no-numeric source material. Each
is explicitly DEMO/TEST ONLY; no real people, original report, converted manuscript,
private source locations or actual-model results are included. Test numbers are
arbitrary, not reconstructed from the first report. The no-numeric cases produce
no metric or chart. Units, periods, noncausal interpretation, uncertainty and AI
issues are retained as author/reviewer text, never certified automatically.

PASS: **6 synthetic unit matrix cases** (exact input/body, components, serializer,
review export and nonmutation), **6 synthetic browser cases** (Importer → Studio
preview → identical Reader DOM → four viewports → draft-only server mock). The
Node VM returns cross-realm objects; export comparison uses the actual JSON bytes,
rather than mistaking prototype differences for lost content.

Original report comparison, real numerical/unit/date reconciliation, regression
interpretation, WACC/DCF/scenario reproduction and underlying model-file validation
are **NOT RUN**: no original PDF or model is safely available in this task. A plan
mentioning receipt of a report does not supply that file. Do not infer its contents
or publish a replacement. RH-E's synthetic-generalization portion is complete;
actual-source acceptance remains an external/private review gate.
