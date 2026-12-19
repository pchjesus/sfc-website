# Research Publishing Harness — execution and QA

**2026-12-19 current handoff:** historical RH-A–F execution log; deployed code plus Studio B++ #45 is complete. Draft [#51](https://github.com/pchjesus/sfc-website/pull/51) records actual-report isolated RP-1/2 tests and both synthetic CI workflows PASS; independent original/JSON comparison, edit/reopen/undo/recovery and owner visual acceptance remain pending. See [RP-1–6](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md) and [RP-5](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md). Do not rerun the completed harness development; no live authorization or publication claimed.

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
| RH-B | Six-type conversion/evidence review implemented | Unit + import browser PASS | Draft #30, base pilot #27 |
| RH-C | Local component creation/editing implemented | Unit + 12 final RH-B/C browser cases PASS | Draft #30; final test addition in #32 |
| RH-D | Reader/Archive/Home refinements implemented | npm + 8 public browser cases PASS | Draft #31, base BC #30 |
| RH-E | Six synthetic types evaluated; original source unavailable | 6 unit + 6 browser matrix cases PASS; real source NOT RUN | Draft #32, base D #31 |
| RH-F | Integrated QA and review handoff prepared | npm + 126 counted mock cases + harness PASS; lab recorded | Draft #32; production/source gates NOT RUN |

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


## RH-F — integrated candidate verification

`release-check` result: **Conditionally Ready for user/code review; NOT READY for
production publication**. The latter requires separate source/content/security,
main merge and deployment approval. No package/framework/dependency, database or
live role/storage change was made. This candidate leaves the approved photos,
About content, seven motion signatures, existing save/CAS/publication controls
and anonymous public access intact. Refactoring judgment: local improvements
only (bounded parser, small body adapter, shared rendering); no platform rewrite.

### Executed checks

| Check | Result / evidence |
|---|---|
| npm test | PASS: static/source contracts, motion, RI, rich/parser, component roundtrips, 6-type matrix, backup, deterministic generated workspace, library and SEO |
| Existing browser-check | PASS 64 cases, seven tabs/motion/roles/editor/Reader/recovery/negative mock paths |
| integrated-check | PASS 11, including 405 rows, import/publish/withdraw/schedule/trash/restore, keyboard and on-demand PDF cleanup |
| people-recruitment-check | PASS 13, public people/recruitment/forms/failure recovery |
| v29 structured Studio | PASS 12, draft settings CAS, no lost local input, save/delete locks |
| RH-A harness browser | PASS: synthetic component preview, precision, XSS as text, shared Reader/Studio DOM, invalid publication |
| RH-B/C editor browser | PASS 12 (10 at BC plus session-revocation clearing and missing-validator fail-closed checks) |
| RH-D public browser | PASS 8, including 0/1/5/20 catalogs, history, Home, four widths, table keyboard and 200% desktop CSS zoom |
| RH-E generality browser | PASS 6, every synthetic packet through import/shared render/draft save/four widths |
| Total counted browser cases | **126 = 64+11+13+12+12+8+6**, plus the separate RH-A harness suite |
| git diff --check | PASS |

An existing busy-state test initially missed a 380ms mock write window under
concurrent browser load. Replaced delay/sleep coupling with a test-only Promise
barrier: it must observe the same locked/inert form and retained input until the
test explicitly completes the write. No production save criteria were weakened.
The first barrier helper accidentally returned the pending Promise to Playwright;
that diagnostic run was stopped, the helper made non-returning, and all 12 cases
then passed. No application patch was used to hide these harness failures.

### Limited local performance regression check

Run `python3 tests/research-lab-check.py` after functional suites. See
[raw lab samples](RESEARCH_HARNESS_LAB.json). Compare RH-A `282c84c` and candidate
application code (at the final fail-closed working tree, with application SHA-256 manifest recorded) on the same local
HTTP/Chromium, no external network, reduced motion, 390/1440px. Three fresh-context
and three same-context reload samples for Home/Research/Studio; five component
render samples each at 1 and 60 table rows, 8 columns. A same-hash navigation was
replaced with an actual reload so warm samples are real new navigations.

- Final candidate fresh-context DCL medians: Home 173.1/230.7ms, Research
  179.4/188.5ms, Studio 108.7/116.5ms (390/1440px). Baseline respectively
  245.8/217.7, 215.5/199.5, 103.8/117.7ms. An earlier cohort had Studio desktop
  cold DCL **29.6ms higher**; the repeat confirms measurement variability, not
  a speed gain. Both the earlier observation and final samples are disclosed.
- Decoded local resource bytes: public 317,799 → 321,693 (+3,894); Studio 215,610 →
  232,763 (+17,153) including the final missing-validator safeguard. These exclude
  external fonts/images and are not production compressed transfer totals.
- 60×8 table DOM rendering median: baseline 0.6ms, candidate 0.7ms; exact row count
  verified. No field-speed conclusion or optimization claim follows from this
  small lab. No timeouts or rendered-row loss observed. The source-hash manifest
  identifies the measured application even though documentation commits follow.
- Actual LCP/INP/field p75, external photos/fonts, throttled low-end hardware and
  independent hosting comparison: **NOT RUN**. This is RH-F regression evidence,
  not authorization to start formal PERF0–PERF4 or change hosting.

### Explicit NOT RUN / release gates

- Original PDF, financial/model inputs, source-page/number/date comparison,
  calculation/causal-interpretation validation and content owner approval.
- Actual Auth/JWT/non-admin token/RLS/Storage/maximum-three concurrency, account
  provisioning/recovery/revocation and public object removal. Existing SQL/source
  and mocks are not live authorization proof. No real writes were attempted.
- Independent security review, Safari/Firefox/physical devices, complete WCAG
  contrast/screen-reader review and actual browser/device zoom (CSS zoom only).
- Production Pages or preview deployment; main merge. No candidate has been
  published to the operating site and no real source artifacts are in the repo.

### Safe user review and recommended order

1. Review **#27 → #30 → #31 → [Draft #32](https://github.com/pchjesus/sfc-website/pull/32)** in dependency order. The
   entire stack is review-only; merging a dependent PR into its feature base does
   not approve main or real-content publication.
2. On the final feature branch, `npm test`; start local static serving on a free
   nonreserved port if needed. `preview/studio-review/` is the deterministic,
   noindex, network-denied synthetic workspace. No remote preview was deployed.
3. Posts → research kind → **표·지표·그래프 편집** → existing component/new insertion.
   Inspect cell/row/column edits, signed decimals, cancel, undo/redo, error line
   navigation and PC/mobile preview. Apply before saving; unapplied dialog fields
   are not recovery storage. Old malformed source can be focused and corrected in
   the raw body; it is not silently imported as a partially valid component.
4. Importer → type-specific external-analysis instructions → synthetic RI JSON →
   field selection → first manual draft save. Export review JSON to a private
   location for real material; evidence/AI notes are not permanent CMS columns.
5. Public checks use local mock packets only: Home photo/link, Research small and
   large catalog, Reader/table/graph and optional PDF actions. Main URLs continue
   serving the current approved code until a separately approved merge/deploy.
6. Before main: inspect diffs and latest CI per exact head, review lab/source byte
   cost and accessibility, perform independent security review, then obtain code
   merge approval. Before actual publication: privately reconcile the original,
   confirm author/rights/metadata, use separately authorized staging for real
   JWT/RLS/Storage tests, approve final content/files, and approve deployment.
7. Rollback is simple while unmerged: retain the current main and decline/fix the
   feature stack. Future production rollback, cached URLs and public object
   retention require an approved operational procedure; hiding a post alone does
   not revoke previously public file URLs.


## GitHub delivery and exact CI evidence

| PR | Base / dependency | Code head | Changed files / verification |
|---|---|---|---|
| [#27](https://github.com/pchjesus/sfc-website/pull/27) | main `9a15a1f` | `282c84c` | 18 paths: rich parser/CSS, shared renderer, RI pilot, Reader cleanup, Studio publication guard, generated synthetic workspaces, unit/browser tests and QA. [quality 46922115224](https://github.com/pchjesus/sfc-website/actions/runs/46922115224) and [Preview QA 46922115341](https://github.com/pchjesus/sfc-website/actions/runs/46922115341) all jobs SUCCESS. |
| [#30](https://github.com/pchjesus/sfc-website/pull/30) | pilot #27 | `0e165b1` | 14 paths: RI types/evidence warnings, `research-editor.js`, Studio hooks/UI/CSS, encoder tests and 10 stage browser tests, generated workspaces, CI/test commands and QA. [quality 46924027006](https://github.com/pchjesus/sfc-website/actions/runs/46924027006) qa/browser SUCCESS. |
| [#31](https://github.com/pchjesus/sfc-website/pull/31) | BC #30 | `8437450` | 9 paths: core deduplication, public Home, Archive, scoped CSS, 8 public tests, generated workspaces/CI/QA. [quality 46925293062](https://github.com/pchjesus/sfc-website/actions/runs/46925293062) qa SUCCESS, browser IN PROGRESS at this documentation checkpoint; not claimed passed here. |
| [#32](https://github.com/pchjesus/sfc-website/pull/32) | D #31 | code/test candidate `3dfdfb5` plus documentation follow-up | Synthetic packet/unit/browser matrix, release/session/write-barrier regressions, lab script/raw samples, CI/test commands and final documentation. Local checks PASS above. Remote checks had not yet been reported at this documentation checkpoint; verify the latest head before approval. |

All four PRs remain **Draft/OPEN**, none merged. Rechecked remote main as
`9a15a1f844a79ac9966c1eb1240592a528f6a882`, unchanged from task start. No candidate
Pages deployment was triggered. CI metadata and local validation certify code/mock
behavior only. An Actions log-download network denial is retained in starting
evidence and is not confused with current successful check metadata.


### Final fail-closed dependency regression

Final review found that an unavailable rich validator could skip the optional
research publication check. Now research publication is refused when the validator
is missing, while the raw source remains editable and recovery/autosave semantics
are retained. The component panel shows an explicit unavailable warning instead of
throwing while typing. Restoring the validator re-enables editing; session revocation
still clears the article and unapplied dialog. No backend policy or other role was
changed. Re-executed all original 100 cases and the updated 26 counted new cases,
plus the separate RH-A harness suite and npm checks: PASS on this application.
Late safeguard and exact failure test reside in #32 so earlier Draft heads and
CI evidence remain reproducible. Final remote checks must be read at the latest
#32 head; earlier successful heads do not certify a later commit.


### Reproducible feature-only CI dispatch

At the final candidate, GitHub reported no check suites or workflow runs for #32,
even after one close/reopen of this newly created Draft PR; the PR remains open
and Draft. Added `workflow_dispatch` to the existing **test-only** quality workflow
on the feature branch, so its exact ref can be tested explicitly without a main
merge. This does not add a deploy job or authorize production. The dispatch result
and exact tested SHA are reported separately; no success is inferred from a request.

## RH-D 후속: Studio Preview 및 Research Reader 통일 (2026-12-03)

- 브랜치: `fix/rh-preview-reader-unify`; Draft stacked PR, 기능 배포·main 병합 이전.
- Research 아카이브 예시 `#reader-demo-N` 및 기존 홈/레거시 `#report-N`을 동일한 `#post` 공개 Reader로 렌더링한다. 구형 `#detail` 구조는 호환성 때문에 아직 보존하지만 예시 진입 경로에서 쓰지 않는다.
- 데모 Reader는 `reportBriefs`의 설명·분석 단계·방법·가정 등 기존 합성 자료만 사용한다. 분석 결과·가상의 성과 수치를 새로 생성하지 않는다.
- 별도 배경/그리드 `preview/research-harness/index.html` 대신 실제 `js/research-reader.js`, `js/cms-core.js`, `js/research-rich.js` 및 공개 CSS를 사용하는 **흰색 SFC Reader** 기반 시안을 제공한다. 해당 시안은 모의 정보이며 운영 서비스에서 공개한 연구가 아니다.
- Studio 독립 테스트 파일 `preview/studio-review/index.html`에 JavaScript 초기화 실패 진단과 안내를 추가했다. 외부 raw-HTML 미리보기 호스트의 작동은 보장하거나 배포했다고 간주하지 않는다. 스튜디오 파일은 네트워크 없는 단일 HTML로 열 수 있으며 로컬 브라우저 테스트를 강화했다.
- 브라우저 테스트에 Reader 배경/DOM 일치, 레거시 라우트, 단일 HTML `file://` 실행 확인을 추가한다. PR 체크 통과 전까지 **NOT RUN** 상태. 외부 호스팅과 사용자 Brave 실기기 확인은 별도 검수 게이트다.
- 실제 데이터베이스·Supabase·스토리지·보고서 공개·운영 배포에 대한 변경 없음. 기존 RH-E/F의 미검증 게이트는 그대로다.
