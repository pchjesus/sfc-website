# SFC — QA / Codex verification handoff (v3.0 + historical records)

**2026-12-21 운영 RPC 완료 (#72):** 병합 전 main `15b18f7`(#74 및 후속 공개 Research 수정 포함). 검증 SQL blob `1616988528a2d05429940b174bca8a0b08ff0190` 운영 설치, 실제 JWT strict 8/8 PASS(실패·부분·미실행 0), 동일 미만료 JWT 권한 회수 및 로그아웃 전후 거부, 실제 자연 만료, private schema 차단, RPC/직접 SQL `27,908,817 bytes` 일치(3/3 DB). 임시 계정·세션·refresh token 0, 기존 관리자 및 Auth 각 1명, 기존 RLS/ACL/DEFAULT PRIVILEGES 보존, 신규 Advisor 경고 0(기존 유출 비밀번호 보호 WARN 1). 소유자 Studio 두 게이지 정상 확인 및 전용 Secret key 폐기·Codex HTTP 시크릿 제거 보고 완료. 공식 Dashboard Usage 수치는 별도 미확인. D4 미적용, #73 별도 검증·승인; 기타 RP-5C·MFA/복구·격리 복원·v3.1~3.4/PERF2·3/H0~H4 유지. 아래 과거 미적용/미검증 상태는 당시 이력이다. [운영 완료 기록](RPC_PRODUCTION_VALIDATION_2026-12-21.md).

**2026-12-19 후속 QA 인수인계 (PR #52):** 문서 정리 전 main `c131e9401c3d7b4cbfce4bd87601f7cf429a4672`, [Pages](https://github.com/pchjesus/sfc-website/actions/runs/50455074787) SUCCESS, [main QA](https://github.com/pchjesus/sfc-website/actions/runs/50455075847)는 실행 결과 재확인. [#51](https://github.com/pchjesus/sfc-website/pull/51) `ee0a0cc` Draft, [quality](https://github.com/pchjesus/sfc-website/actions/runs/50446211324)/[preview](https://github.com/pchjesus/sfc-website/actions/runs/50446211336) SUCCESS; 비공개 실자료 자동 검수는 보고된 결과이며 독립 원문 대조·재열기/undo/복구·사용자 검수는 대기. 다음 작업은 [RP-1~6](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md) 및 [RP-5A/B/C·도메인](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md)의 수용 기준 적용. 현재 6/6 CMS RLS, 빈 Auth/admin/Storage 및 main 보호 미설정 관측은 실제 JWT 보안 PASS가 아니다. 승인 없이 운영 변경 금지. 아래 이전 CI·리뷰 기록은 당시 SHA에만 유효.

**2026-12-19 최신 검증 인수인계:** 이 문서의 과거 2026-12-02 'Current handoff'는 역사 기록이며, 현행 `main` 기준선(이번 문서 PR 이전) `f86b2ac3` 및 [정적/전체 브라우저 QA](https://github.com/pchjesus/sfc-website/actions/runs/50438400077)·[Pages 배포](https://github.com/pchjesus/sfc-website/actions/runs/50438398969)는 모두 성공. R0–R8, RH-A–F, NAV-10, Studio B++ #45, People #47의 **코드/모의 QA는 완료**. 실제 Auth/JWT/RLS/Storage와 첫 보고서 발행은 NOT RUN. [현행 릴리스 기준](RELEASE_BASELINE_2026-12-19.md) · [L0–L6 보안/자료/승인 게이트](V3_RELEASE_PREPARATION.md). GitHub Pages 프런트엔드 + Supabase 백엔드 유지(Cloudflare 이전 계획 없음). 새 채팅에서는 문서가 아닌 **live main SHA·CI**부터 재확인.

**Current handoff (2026-12-02):** [CURRENT_BASELINE.md](CURRENT_BASELINE.md) is the source for latest Readiness QA; [V3_READINESS_PLAN.md](V3_READINESS_PLAN.md) defines R0–R8. PR #21 and #22 merged; 100 mock cases PASS; post-merge CI and Pages workflow SUCCESS (see exact runs in baseline), separate security review and live HTTP not confirmed, live Auth/RLS/Storage NOT RUN, D1 SQL candidate unapplied and real accounts deferred. [Release preparation](V3_RELEASE_PREPARATION.md) and [independent audit request](V3_FULL_AUDIT.md) specify current scope. Below is the historical 2.0 checklist, not evidence of real execution; apply current preflight and file-publication restrictions.

**Target:** https://pchjesus.github.io/sfc-website/  
**Private Studio:** https://pchjesus.github.io/sfc-website/admin.html  
**Repository:** `pchjesus/sfc-website`, `main`  
**Backend:** Supabase `nnoicikkennbihjdoivt` (Seoul), PostgreSQL and Supabase Auth.

## Scope delivered

- Public: login confined to top-right header, no visitor signup prompt, fully public Research/Activities/People/Recruitment/Updates.
- Recruit: CTA in Recruitment -> native accessible dialog -> PDF inline preview -> PDF download plus optional DOCX. **No official files uploaded**, so placeholder is honest.
- Backoffice: one `superadmin` permission class only (max three allowed); post drafts with local scratch recovery and debounced **server autosave for drafts**, explicit publication, future scheduled availability, trash/restore, revision previews.
- Studio editors: Home/About copy, People, Activities, Recruitment status/dates/files, superadmin account list.
- Publishable key only. Database RLS controls every protected table and Storage write. No service/secret keys.
- Static SEO improvements: one root canonical, generic OG preview, robots.txt and sitemap.xml. **Per-report social previews are not available on hash routes**, which need static/SSR rendering to support.

## Preflight

```bash
npm test
# or without npm/package install:
node tests/static-check.mjs
```

No package installation needed. Review `sql/sfc-integrated-2.0.sql` before making any additional database changes; migration is **already applied** to the dedicated SFC Supabase project. Do not reapply historic v1.3/v1.4 migrations blindly. The older SQL files are retained as migration history.

## Manual browser QA (desktop 1440px, tablet 768px, mobile 360px)

1. Home nav: top-right LOGIN, mobile menu open/close, menu keyboard Escape, no ADMIN LOGIN in footer. Click LOGIN -> Studio; click Studio homepage -> `index.html#home`.
2. All public tabs load with no sign-in. Research demos clearly labeled SAMPLE while no actual public research exists.
3. Recruitment: Application CTA is always available; without a configured PDF, modal explains form not yet registered and has **no broken download link**. Native Escape, × button, backdrop click, focus restoration.
4. With a test *public* PDF and DOCX uploaded by an approved superadmin, verify preview renders, download/open works without login in new incognito session. Never upload filled application forms or private information into public Storage.
5. Supabase Auth: only first verified user explicitly bootstrapped from SQL Editor can log in. Nonlisted authenticated users are redirected away and cannot view Studio. Public signups should be disabled via Supabase Auth configuration.
6. As approved superadmin, create draft, wait >3 seconds, reload page and verify saved draft; edit and save; publish instantly, verify #updates and #research and home; unpublish and verify gone from public. Check image/PDF upload. Cancel changes and use scratch recovery.
7. Schedule test article 10 minutes into future. Verify not public while future, then visible after scheduled time with no cron. Check client timezone vs UTC storage handling.
8. Move post to trash, verify immediately not public; reopen from Trash, restore; see revision history, restore a previous snapshot into editor and save. Finally permanently delete test post (test content only).
9. Populate site copy. Verify About, first hero slide and recruitment text update on page refresh. Don't allow external HTML to run from text fields.
10. People: add, hide, reorder, edit and remove a sample profile. Public shows actual profiles only when visible. Curriculum: add/edit/hide sessions, public stage filters and inline details, fallback behavior when no published sessions.
11. Recruit: set start/end dates, planned/open/closed, verify automatic time-bound status. Upload PDF and DOCX, test unauthenticated access.
12. Access: add second superadmin by **existing** Auth email. Create max three and attempt a fourth (should fail in DB even under concurrent requests). Verify self-removal and removal of last admin are denied. Removing a superadmin should revoke writes immediately in the next API call.
13. As superadmin, use **계정 관리 → 데이터 백업(JSON)**. Inspect that the archive contains all six CMS tables and includes deleted drafts/revisions. Note the archive contains sensitive unpublished content, and **does not** include original Storage objects or Auth accounts. Test exporting with 0 and multiple posts. Local backup verification exists; no production restore UI is implemented.
14. Security negative tests **using non-admin token**, not service role: attempt `cms_posts.insert`, `cms_people.insert`, `cms_sessions.update`, `cms_site_settings.update`, `cms_admins.insert`, Storage upload, `cms_post_revisions.insert` — all must fail. Anonymous SELECT of future scheduled/draft/deleted posts should return zero.
15. Accessibility: keyboard tab order, focus visibility, modal close focus, contrast, reduced-motion preferences, narrow-screen overflow, soft reveal animations.

## Required initial activation

1. Create an Auth user in the SFC Supabase project's Authentication > Users.
2. Disable public signup in Auth providers settings.
3. Allow `https://pchjesus.github.io/sfc-website/admin.html` in Auth redirect URLs for password recovery.
4. In SQL Editor as trusted project owner, bootstrap the first superadmin **after the user exists**:
   ```sql
   insert into public.cms_admins(user_id)
   select id from auth.users where lower(email)=lower('YOUR-ADMIN-EMAIL');
   ```
5. Confirm affected row count = 1; sign in, then manage the other two superadmins through Studio.

**No Auth user currently created by this patch.** Real sign-in, PDF file rendering, role provisioning, and true E2E database write tests remain pending. Static checks are not a replacement for browser/integration tests.

## Risks to audit

- Unsaved local scratch uses sessionStorage and is device-local only. Published posts do **not** auto-publish unsaved edits.
- File replacement produces a new public Storage object; old uploaded media is not automatically garbage-collected. Retention/backup plan and secure deletion of any accidentally uploaded private file should be checked.
- PostgreSQL revisions record every insert/update; test retention/growth under auto-save. Consider future coalescing if drafts are large.
- Actual mail deliverability, password recovery redirect, Supabase signup settings and recovery links are not controllable through these repository files.
- Free-plan project costs and automatic backup depend on plan/usage; establish and test external backup and restore procedure before a real recruitment cycle.
- Hash-based public article routes have limited search indexing and social sharing previews.
- Financial reports need appropriate authorship, source and non-investment-advice disclaimer before publication.

## 2026-11-25 verification and fixes

Baseline: fetched `origin/main`, `067684cccceebf6507b1b9939e20ac3cb52be341`.
The worktree was clean before this review. No production data, Auth account,
Storage object, database policy or migration was changed.

### Confirmed defects addressed

- Editor selection was allowed during a save; late responses could replace the
  selected article. Block user selection until the save completes and cancel
  the previous editor's timers when selecting another article.
- Manual saves unconditionally reapplied the response and cleared dirty state,
  discarding text entered while the request was pending. Compare raw input and
  selected files; retain newer input, scratch and dirty state, then autosave
  remaining draft edits. Track file input changes as unsaved work.
- Draft saves reapplied a server response whose trigger clears `scheduled_at`.
  Preserve the intended local schedule and include it in session scratch.
  Scratch now retains raw inputs (including invalid URLs) and is scoped to the
  verified user. Files themselves cannot be restored from sessionStorage.
- Failed/conflicting autosaves retried indefinitely. Stop automatic retries on
  failure, display failure state and leave input available for explicit retry.
- Revision restoration of a draft started an automatic write despite promising
  an explicit save. Restore into the form without scheduling a write; subsequent
  normal edits still use draft autosave. Discard stale history responses after
  article selection changes.
- Permanent deletion lacked the update-version guard used by edit/trash/restore.
  Require matching `updated_at` and an actually returned deleted row.
- Public content shared Studio's persistent authenticated client; a superadmin's
  broad RLS read could include scheduled posts. Use a separate nonpersistent,
  anonymous client and explicitly filter release time in public queries. RLS
  remains authoritative; the browser time filter is an additional constraint.
- Reloading the public feed with no research did not restore the SAMPLE home
  fallback after real research disappeared. Reset visibility in both directions.
- Malformed percent-encoded hashes crashed route rendering. Fall back to home.
- Mobile header controls clipped, and Studio's post grid overflowed at 360px.
  Reduce header gaps and allow the single-column editor/sidebar grid to shrink.
- Use a unique stable key order for backup pagination. The export still does
  not provide a transactionally consistent database snapshot.
- Defer Auth callback checks to a later task (including token refresh), rather
  than potentially calling Supabase Auth while its callback holds a lock.
  Do not discard scratch on a reported sign-out error.

### Reproduce local checks

```bash
npm test
python3 tests/browser-check.py
# Browser suite requires Python Playwright and Chromium on PATH.
```

The browser suite starts and shuts down its own ephemeral HTTP server, blocks
all external requests and injects `tests/fixtures/supabase-mock.js`. It exercises
real application scripts and DOM in Chromium, but does **not** emulate or prove
PostgreSQL RLS, Storage security or real Supabase Auth behavior. Fixture data and
addresses are artificial test inputs only. Screenshots are written under `/tmp`.
A baseline checkout failed the malformed-hash regression with `URI malformed`.

Result: `npm test` passed; all **18 browser scenarios** passed; `git diff --check`
passed. These are local results, not a deployment certification.

Coverage: seven public routes and six Studio panes at 1440/768/360px, mobile menu,
recruitment placeholder/Escape/focus, configured PDF/DOCX link and iframe URLs,
anonymous/nonlisted-user UI rejection, slow manual saves/newer input, autosave,
optimistic conflicts, request errors, scheduled payloads, trash/restore, explicit
revision restoration, guarded permanent deletion, invalid uploads and raw scratch
recovery across reload. Responsive screenshots were inspected; external fonts and
photos were intentionally blocked, so their appearance is not certified.

### Security review and unverified integration

Source review: the integrated SQL removes former role policies/functions, uses
`is_superadmin()` with a protected definer/search path, checks membership for
protected writes, and protects revision creation with a trigger. The superadmin
guard takes `pg_advisory_xact_lock(8820,3)` before counting, rejects a fourth
account, and rejects self/last-account deletion. Public post policies constrain
status, deletion and release time. Storage writes require superadmin membership,
with MIME/size limits; public bucket objects remain publicly readable even after
post deletion. These are source findings, **not live policy introspection**.

Live Supabase Auth settings GET was blocked by the network proxy with HTTP 403.
No usable real test accounts or privileged database connection were supplied.
Consequently the following remain **unverified**:

- Real login/recovery/email delivery, disabled signup and redirect configuration.
- Actual installed RLS/grants, authenticated non-admin write-negative tests,
  forged-token rejection, immediate revocation, concurrent fourth-superadmin
  insertion, and self/last-admin removal in the running database.
- Actual revision trigger output, schedule boundary visibility at database time,
  cross-device concurrent edits, and transactional behavior under failures.
- Real PDF rendering/download bytes, uploaded DOCX, anonymous public Storage GET
  and prohibited upload attempts. Local tests verify link wiring, not these.
- Safari/Firefox, physical touch devices, external image/font rendering and a
  complete accessibility/contrast audit.

Use a separate staging Supabase project with disposable verified admin/non-admin
accounts for those write tests. Do not run historical migrations or destructive
negative tests on production merely to complete this checklist.

### Remaining risks and structure assessment

- Site/recruitment settings and People/Activities do not have the post editor's
  optimistic concurrency guard. Concurrent saves can overwrite another editor;
  avoid simultaneous edits until server-owned versioning is added and tested.
- Settings/structured forms do not share the post editor's scratch/dirty guard.
  Navigating away can lose unsaved changes; in-flight pane reloads may replace
  those forms. The post-editor fixes do not certify these separate forms.
- Draft schedule intent is local scratch, not cross-device server state (the
  existing DB trigger clears schedules on draft rows). Draft file selections
  must be reselected after reload. No offline multi-device merge is provided.
- Public/admin lists are capped at 300 and history at 40. Older direct article
  links can appear missing; export stops rather than silently truncating at its
  safety bound. Concurrent table mutations can still affect paginated exports.
- Uploads and content saves are separate operations. Partial failure/replacement
  may leave public orphan files; never upload private applications. Old public
  media and revision snapshots require an explicit retention policy.
- An already-open public page needs refresh to discover newly released or
  revoked posts; only recruitment status currently refreshes on a timer.
- Hash routes retain generic share/search metadata. Source was pushed to `main`;
  GitHub Pages deployment remains unverified (see publication record below).

Refactoring assessment: **local improvement**, not a rewrite. The existing
framework-free separation of core/public/editor/structured Studio is adequate.
Save-state ownership and tests needed immediate attention; structured-editor
versioning, list pagination and unified dirty/recovery handling are the next
review triggers. No trend of historical bug frequency is asserted.

### GitHub publication record

The validated changes were committed as `c0f5c53` (code and browser regressions)
and `a326450` (verification report), then pushed successfully to both `main` and
`codex/editor-safety-and-responsive-qa`. A read-only `git ls-remote` confirmed
both remote refs at `a326450fceaf83b287e5ab80cf14a83882859270`.

PR creation was attempted with the title “fix: prevent CMS edit loss and improve
responsive verification” and a description of the fixes, all 18 passing browser
scenarios and live-integration gaps. GitHub's GraphQL request failed with
`Forbidden`, so **no PR was created**. The changes are already on `main`; do not
interpret the pushed review branch as an open PR.

The GitHub Actions runs API also returned `Forbidden`. Requesting the public
Pages URL was denied by the network proxy with HTTP 403 before reaching the
site. Thus the Git ref update is confirmed, while Pages build/deployment and
served application content are **unverified**. The proxy response is not
evidence of an application-level HTTP 403 or a failed Pages deployment.


## v2.3 — Motion & interaction overhaul

Integrated above Codex's verification commits; retain all editor save-state,
anonymous-public-client, backup-order, malformed-hash and responsive fixes.
No SQL migrations or production data changes were made in this motion release.

- Shared keyed list reconciliation and position/height transitions for both
  sample and CMS curriculum, Research filters/search/grid, and Updates filters.
- Stable filter controls, animated selected marker, retained DOM when unchanged,
  keyboard-visible focus, open-row identity, interruption/cancellation.
- Contextual entry effects (rise, opposing sides, stagger, image mask), visible-only
  hero motion with pause and synchronized CTA, scroll reading progress.
- Consistent CTA and hover feedback, smooth disclosures and native modal transitions;
  Escape, focus restoration, fallback when the official form is absent.
- Preserve Research filter/layout/scroll on return; public fallback restored
  when live curriculum/people/research is removed.
- Added four mock-browser regression scenarios to the original 18 (motion,
  reverse/rapid filter, sample/live switch, scroll return, reduced motion).
- GitHub Actions runs the original static suite and the extended Chromium suite.
  A test result is valid only if that specific workflow run succeeds.
  Browser fixture tests do not certify live Supabase, physical devices, Safari/Firefox,
  external photos/fonts, actual PDF bytes, or motion visual quality.

## v2.3.1 — Motion pacing and symmetric swaps

- Page 1040ms, Recruitment 1450ms, section reveal 1120ms, mask reveal 1350ms, filter reflow 900ms, photo fade 1650ms, modal 620/480ms. Buttons remain responsive; no intentional delay before state changes.
- Disjoint result sets dissolve without a directional slide; shared items retain identity and move with the same layout timing. Old lists use a noninteractive document-positioned snapshot, removed on completion or interruption. No DB changes.
- Hero pause button removed; three equal-width selection buttons and full-width progress. Click active number to toggle autoplay; focus/hover controls pause temporarily and reduced-motion disables autoplay.
- Application CTA uses distinct coral hover and dark text. Fixed hover-induced horizontal movement in rows; slower disclosures and mobile navigation.
- Three additional Chromium tests assert forward/reverse equal keyframes for one-to-one Research and unequal Activities swaps, and Recruitment duration/color. Existing tests updated to check hero controls and wait for transitions.
- Real visual preference and actual device performance require user review; mock tests do not validate live Supabase.

## v2.3.2 — Balanced pacing

Page 600ms; Recruitment 640ms; reveal 880ms; mask 1050ms; reflow and disclosure 620ms; photo fade 1450ms; modal 460/320ms; hover 260ms. Preserve symmetric swaps, hero controls and reduced-motion support. Raise starting page opacity to improve perceived responsiveness. The prior run passed 24 scenarios but failed the CTA hover assertion; the hover regression now waits for entrance motion to settle and asserts computed color using Playwright's retrying assertion. Explicit CTA hover selector retained. Domain configuration unchanged.

## v2.3.3 — Fine pacing adjustment

Previous v2.3.2 GitHub Actions run 45635951984 completed successfully (static and Chromium). The previously failing CTA hover test passed after its fix. Page 520ms, Recruitment 570ms, content reveal 780ms, mask 950ms, list reflow/disclosure 550ms, photo fade 1350ms, dialog 410/300ms, hover 240ms. Preserve direction-independent motion, CTA, DOM identity and reduced motion. Updated timing assertions; new CI result must be verified separately. No content or database changes.


## Photography candidate (separate review branch)
User-selected second hero Pexels 7693142, third 7691715, Selected work 8068695, About 7731374 desktop/mobile. First hero and OG remain the original Unsplash 1486406146926-c627a92ad1ab. No motion, layout, CMS or permission logic changes. Review actual photo visibility, cropping and contrast with network enabled; mocked browser runs block external photography, so cannot certify image rendering. See docs/PHOTO_REVIEW.md. Do not merge until owner approval.

## 2026-12-02 — Academic identity / preflight integration
PR #24 design retained, no rollback. Final design runs 46671533129 and 46671533130 SUCCESS.

PR #22 검증 후보 `d12c9ecf251d41000f5acea4e7af8520b151ebee` → 병합 `2887fb12e987c5922f498e84d872605ce92bb5fa` (후보와 병합본 파일 차이 0). [후보 QA 46673125221](https://github.com/pchjesus/sfc-website/actions/runs/46673125221): 64+11+13+12=100 mock PASS. [Preview QA 46673125085](https://github.com/pchjesus/sfc-website/actions/runs/46673125085): 최초 Ubuntu 글꼴 의존성 다운로드 실패, 재실행 SUCCESS 및 모션 영상/스크린샷 생성. [Codex 1차](https://github.com/pchjesus/sfc-website/pull/22#issuecomment-7315115211)·[2차](https://github.com/pchjesus/sfc-website/pull/22#issuecomment-7315276414): 동일 후보 일반 코드 리뷰 발견사항 없음; 별도 보안 리뷰 완료 미확인. [병합 후 QA 46675770037](https://github.com/pchjesus/sfc-website/actions/runs/46675770037): static/browser SUCCESS. [Pages 46675766189](https://github.com/pchjesus/sfc-website/actions/runs/46675766189): build/deploy SUCCESS, 외부 실제 HTTP 응답 독립 확인 불가. 실제 Auth/JWT/RLS/Storage 및 미디어 복원 NOT RUN.

Ownership/Handover H0–H4 planned: [roadmap](OWNERSHIP_AND_HANDOVER_ROADMAP.md). Documentation only; no H work, production change or transfer started.

## 2026-12-02 — Performance & Efficiency planning

PR #25 merged c919af047004df161c1ca13c20f65714d5251d78; post-merge QA 46698772663 and Pages 46698770471 SUCCESS. [PERF roadmap](PERFORMANCE_AND_EFFICIENCY_ROADMAP.md) approved for documentation only. Source inventory is not live transfer bytes or Lighthouse/field evidence. PERF0–4 NOT STARTED; await report receipt or developer consultation (December 9) and explicit scope approval. Preserve all 100 regression cases, seven approved motion signatures and authorization/publication safety. No changes to runtime, dependencies, CI configuration, DNS, hosting or DB; no performance gain claimed.


## 2026-12-03 Research Publishing Harness candidate (unmerged)

See [RH-A–RH-F execution and QA](RESEARCH_HARNESS_QA.md) for stage scope, exact
local/CI evidence, synthetic-only materials, 126 counted browser cases plus the
RH-A harness suite, performance cost, user paths and explicit NOT RUN release
requirements. This is a separate feature stack (#27 → #30 → #31 → #32), not
main/Pages approval. Real source, independent security and live authorization
are not certified by these mocks. Production data and accounts were not changed.


## 2026-12-04 NAV-5~8 — Home 간소화·모션 피로 감소 패치

**실행 기준:** NAV-1~4 운영 HEAD `848aebe4`; 로드맵 PR #38 main `a97a063d`; 구현 PR #39 main `cf46bb67`. 경로 [NAV Discovery Roadmap](NAV_DISCOVERY_ROADMAP.md).

**동작:** Home Hero의 기존 3장 슬라이드·첫 진입 타이포·사진·슬라이드 조작 연출 유지. 내부 탭 첫 방문 280ms / 시작 불투명도 .88 제목 전환만 허용; 페이지 전체 .34s CSS 입장 효과, 스크롤 내용/목록/카드 자동 등장, 재방문 재생 제거. About 단계 도식, Research 필터·정렬, Activities 구간 전환, People/FAQ 펼치기 등 사용자 조작의 의미 있는 반응은 유지. 홈의 Why SFC·15 weeks·Join strip는 각 상세 탭이 담당하게 하고, 4개 바로가기/대표 연구 1개/실제 공지·활동 최대 2건(존재 시)만 남김. 원문 미발행 시 Featured는 DEMO로 표시하고 새 연구의 실제 공개 승인은 진행하지 않음.

**합격 증거:**
- PR #39 [통합 CI](https://github.com/pchjesus/sfc-website/actions/runs/47292985718) **SUCCESS**: `npm test`, 기존 9개 브라우저 스크립트 및 `tests/nav-calm-browser-check.py`; 360·390·768·1440px 새 탭/홈 검증.
- PR #39 [독립 모션 시각 CI](https://github.com/pchjesus/sfc-website/actions/runs/47292985770) **SUCCESS**: 정적 계약, Playwright, 모션 비디오·스크린샷 아티팩트.
- main [사후 QA](https://github.com/pchjesus/sfc-website/actions/runs/47293585800) **SUCCESS**; [Pages](https://github.com/pchjesus/sfc-website/actions/runs/47293584073) build/deploy **SUCCESS**, code SHA `cf46bb67114663222e63e40616f9468412784250`.
- 이전 PR 임시 커밋에서 구 모션 시간·효과를 전제한 검증이 실패했으며, 새 요구사항의 *실제 행동 검증*으로 교체하고 재실행하여 최종 후보 두 워크플로에서 모두 합격했다. 기능/보안 테스트는 제거하지 않음.

**미검증 / 해석 한계:** GitHub Actions의 네트워크 차단 모의 브라우저 결과는 외부 이미지 로드·실제 단말 피로감이나 운영 Supabase Auth/RLS/Storage를 인증하지 않는다. 운영 주소의 외부 HTTP 응답 별도 독립 확인 NOT RUN. 실제 보고서 PDF·작성자 허가·정식 발행 NOT RUN. 성능 개선 수치 미측정. 새 라이브러리나 DB 변경 없음.

**복구:** patch 직전 code-equivalent `a97a063dac1eacb9069a04ee0cb2ef5f31552d14`; 이전 NAV-1~4 `848aebe4b963e15662c164bb41384f9d8161c497`. 실 콘텐츠 발행을 수반하지 않는 코드 롤백은 별도 조작 승인에 따라 수행.


## 2026-12-19 — Studio B++ 선택적 표 강조/그래프 방향 검증 후보 (PR #45)

**범위:** Boyacto·Antigravity B+ 통합 결과에 추가하여 표 첫 행 강조(기존) / 첫 열 강조(선택), signed 막대 가로(기존) / 세로(선택)를 제공. 공용 `js/research-rich.js` 파서·렌더러와 `js/research-editor.js` 저장·미리보기 및 RI 0.1 프롬프트만 변경. 새로운 `:::table-column`, `:::bars-vertical`만 opt-in; 기존 본문·RI 스키마·보고서 수치 보존. 새 테스트: `tests/research-style-browser-check.py`, `tests/research-rich-unit.mjs`, `tests/research-editor-unit.mjs`, `tests/research-importer-unit.mjs`. 전체 회귀 테스트는 그대로 유지하고 모달 키보드 Tab 순서에 새 표시 선택 컨트롤을 추가한 점을 기존 B+ keyboard QA에도 반영.

**검증/인수:** PR #45의 SHA별 정적·모의 브라우저 CI와 통합 UI 모션 CI 결과를 확인하고 `main` 병합·Pages 후 별도로 SHA를 대조해 기록. Mock UI/단위 테스트는 원문 PDF의 수치·인용 검증이나 실운영 Auth/JWT/RLS/Storage/권한/파일 공개 수명을 인증하지 못함. 실제 보고서 검증은 [Pipeline next steps](RESEARCH_PIPELINE_NEXT_STEPS.md)와 별도 콘텐츠 공개 승인에 따름.

**분리된 PR #46:** People 이미지 복사 억제·약력 구조화는 현재 Studio B++ PR 범위 밖. 실제 사진 컬럼/조회 및 승인된 초상권·사진 소스 검증 미실행.


## 2026-12-19 — People 약력/초상 선택적 보호 릴리스 후보

근거: [People Photo Protection](PEOPLE_PHOTO_PROTECTION_RELEASE.md). 기존 학회 운영진 사진이 등록되거나 SQL이 적용되었다고 주장하지 않는다. 전용 새 브라우저 QA: `tests/people-photo-protection-check.py` (모의 SFC 이미지, 스키마 없는 DB, 공개 프로필, 잘못된 URL, 제한된 이벤트 처리와 텍스트 정상 복사, 4가지 반응형 너비). 원래 PR #46은 Studio B++를 포함하기 이전 브랜치이므로 최신 main에서 분리한 PR로 적용. 실제 개인정보 공개/Storage 접근·DB RLS 등은 별도 소유자 승인 게이트. 완료 시 운영 main HEAD, 사전·사후 CI, Pages SHA 기록 예정.
