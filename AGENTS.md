# SFC website — Codex coding & QA guide

**2026-12-20 v3.0 출시 전 기준선 최신화 (PR #58~#61 병합 · PERF1 5회 실측 완료):** 기준 `main` `dca7f5c25c74e4cdc4d26a63cb3caaec2c914b21` ([CI #50586786174](https://github.com/pchjesus/sfc-website/actions/runs/50586786174) 17종 Playwright SUCCESS, [Pages #50586784773](https://github.com/pchjesus/sfc-website/actions/runs/50586784773) SUCCESS). PR #58(RP-4H2), #59(RP-4H3), #60(PERF1), #61(RP-4H4 선별) **코드 구현·합성 테스트·배포 완료**. 실배포 Pages 5회 공식 재측정(Chromium 159, 390×844 Slow 4G+4×CPU): 모바일 Cold LCP `6,272ms` → **`2,544ms`** (2,508–2,580ms, -59.4%), 이미지 4장 268.3 KiB, CLS 0.0046; Desktop Cold LCP **428ms**; PERF2/3은 v3.1+ 이관. 비공개 `dca7f5c` 격리 RP-4H5(7/7, 16p 물리=표지+15p 본문 확인, 권리·`sealReview`·번들·stale 차단·200% 확대) PASS 보고 — **사용자 최종 수용(L5) PENDING**. 출시 차단 잔여: **RP-5A**(공개 가입 차단 `FAIL` P0, 최초 관리자 SQL bootstrap·MFA, `main` 보호 `qa`/`browser` P1), **RP-5C**(실 3역할 JWT/RLS/Storage/복구 L3 `NOT RUN`), **RP-6**(L4 권리·L6 공식 발행 `NOT RUN`). C4 `photo_url` 롤백 시 일괄 NULL/DROP 금지(백업 후 영향 행/객체만 복구); C5 v3.0은 로컬 SHA-256 검수 번들+운영 승인 절차로 운용하고 서버 강제는 v3.2 이관. [감사·실측 보고서](docs/RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md) · [RP-4H 현황](docs/RESEARCH_HARNESS_HARDENING_ROADMAP_2026-12-19.md).

**2026-12-19 Boyacto 실자료 추가 발견사항 — 최신 실행 기준:** [Research Harness 출시 전 보완 RP-4H1~H6](docs/RESEARCH_HARNESS_HARDENING_ROADMAP_2026-12-19.md). 이전 #56 자동 검수 보고는 유효한 역사적 증거이나 RP-4 최종 수용을 보류한다. 기존 #54 기준선/세로 막대/muted 및 #55 편집 안전성은 유지·재검증, 신규 결함은 재현 후 최소 수정. 숫자·표·파서 안전, 저자/권리와 검토 근거 보존/발행 게이트를 출시 전 필수로 추가하고 문서 표현·목차·그래프 확장은 선별 시행. 비공개 검수 자료는 저장소/Pages/Actions에 올리지 않는다. RP-5A/C 보안 게이트와 PERF1 우선순위는 유지·병행 가능; 실제 구현 및 운영 변경·공식 발행은 별도 승인. 이 문서 반영은 개발 착수/통과가 아니다.

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](docs/RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 후속 출시 준비 통합:** [Boyacto 선별 통합·검수 기준](docs/LAUNCH_READINESS_INTEGRATION_2026-12-19.md) 우선. 최신 RP-3 main `ae2db0e` 기반으로 People 공개 사진 등록/철회 UX·저장 충돌·파일 확인 기록, Studio TSV/서식/undo, 읽기 전용 공개 권한 감시 및 도메인 URL 일치 도구를 통합한다. 코드 후보와 CI/병합/배포 상태는 live HEAD에서 확인. 실제 photo_url migration/사진 공개, Auth 가입 차단·최초 관리자/MFA, DB/Storage 실권한 및 DNS 변경은 미실행·개별 승인. RP-4 원문/JSON/사용자 시안 수용 및 RP-5A/B/C·L0~L6 유지. 원본 PDF 한정 예외 외 실제 검수 자료 공개 금지.

**2026-12-19 #51/#54 후속 실행 기준:** [RP-3 수정·RP-4 수용 인수인계](docs/RP3_RP4_REVIEW_HANDOFF.md). #51 `a09b7ab` 문서 검수 및 CI SUCCESS, main `670d22c`에 병합; Antigravity의 RP-1/2 7/7 자동 검수 보고는 기록으로 수용하되 비공개 원문/JSON 전수 대조와 사용자 시각 수용은 PENDING. #54는 기준선·비강조 범용 기능 및 리뷰 보완 후보(명시적 기준선 문법, 하위 호환, 축·접근성·편집/저장 회귀); 실제 병합/배포·CI 상태는 live 확인. RP-4 4/4는 Antigravity 보고, 상세 실자료 증거/사용자 통합 시안 검수 대기. 다음 작업은 RP-4 수용 및 RP-5A/B/C 운영 준비(개별 승인), RP-6 발행 별도 승인. 이전 Antigravity 대기 지침은 이 사용자 승인 범위의 검수/수정/병합을 막지 않으며, 추가 개발·운영 변경을 자동 승인하지 않는다.

**2026-12-19 coordination hold:** after the documentation sync, the owner is continuing PR #51 and subsequent approved development in Antigravity. Do not independently implement, merge or alter that branch, start RP-3/5, or touch production until the owner returns with a review request or a new explicit scope. Re-read live main and PR heads/CI then. [Documentation map](docs/DOCUMENTATION_INDEX.md) identifies authoritative plans vs historical work logs.

**2026-12-19 후속 기준 — 보안 자문·실자료 진행 최신화:** [RP-5 운영 보안·도메인 실행 명세](docs/RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) 우선 적용. main `bb4a7ae` CI/Pages SUCCESS, Draft [#51](https://github.com/pchjesus/sfc-website/pull/51) `ee0a0cc` CI/preview SUCCESS, RP-1/2 자동 검수 보고 완료·최종 수용 대기(비공개 JSON/화면·원문 대조·저장 복구 확인 필요). 운영 DB 읽기 전용 예비 확인: CMS RLS 6/6, Auth/관리자/게시물/미디어 0, sfc-media public, photo_url 없음, 보안 advisor warning 이상 0. main 보호/Rulesets 없음. 자문상 공개 가입 활성은 독립 미확인. RP-5A(가입·MFA·초대/allowlist·main 보호·파일 정책), RP-5B(H0/PERF0), RP-5C(실 JWT/RLS/Storage/복구·독립 보안), 선택적 H1/H2-D(도메인)를 구분. 운영 설정 및 도메인 변경, 실제 발행·PR #51 병합은 이 문서 승인 범위 밖.

**2026-12-19 후속 승인 — 원본 참고자료 예외:** 사용자 공개 저장소 등록 승인에 따라 첫 번째 16페이지 최종 결과보고서 1부만 [GitHub 참고 원본 PDF](https://github.com/pchjesus/sfc-website/blob/a21cde97798466f6988f26ae63b88aa9eac0c01e/reference/research/study-sangsaeng-plus-final-report.pdf)에 보관한다. 브랜치 `reference/pre-foundation-report`, 경로 `reference/research/study-sangsaeng-plus-final-report.pdf`, 원본 Git blob `2a5014353093058eb1bc590e5430e3ef5769b1c2`, SHA-256 `62fd387ef8cb1f86005f5653ead51174dbb011204a083650d57615edc64e5388` (833,853 bytes). 이 파일은 공개 저장소에서 접근 가능하나 Pages 배포 브랜치 main에는 넣지 않는다. 기존 비공개 원본 금지 규칙의 **이 파일 한정 예외**이며, 다른 제출본·검수 JSON·개인정보·미승인 자료는 여전히 공개 금지. 공식 홈페이지 Research 발행, Supabase 등록, L0~L6 및 공동저자/프로그램 권리 확인은 별개이며 RP 구현 착수도 미승인. 다음 작업자는 위 고정 링크에서 원본을 얻어 해시를 확인할 수 있다.

**Latest task scope (2026-12-19):** read [RP-1–RP-6](docs/PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md) and [release gates](docs/V3_RELEASE_PREPARATION.md) before work. Two privately supplied editions of one pre-foundation study; one article and one approved PDF, not a new SFC research achievement. Preserve source content without academic critique or revision. Do not start implementation until separately authorized; no real content in public branches, CI logs/artifacts or Pages previews, no unapproved production writes or external AI transfer. Use synthetic fixtures for code PRs and the common Studio/Reader path.

Current repository (not a permanent ownership assumption): `pchjesus/sfc-website`. Static GitHub Pages site with a Supabase backend.
Read `docs/CODEX_QA.md` first and run `npm test` before changing anything.

- Preserve existing Institutional Finance × Modern Editorial aesthetics: minimal layout, clear hierarchy, modest motion, mobile readable.
- Current production authorization: at most three operational superadmins. D3.1 includes an independent single developer role frontend and unapplied SQL candidate; no real account or production role migration until separate approval. No public login requirement or ordinary member role. All private functionality must be enforced by Supabase RLS (never rely only on hidden UI).
- Frontend can contain only public Supabase URL and publishable key. Never commit `service_role`, secret key, passwords, tokens, or application submissions.
- Recruitment public PDF/DOCX in `sfc-media` is safe only for **blank application templates**, never completed submissions.
- Keep legacy Research SAMPLE content clearly separate from actual published research.
- Do not generate imaginary official people, reports, dates or application templates.
- SQL file `sql/sfc-integrated-2.0.sql` was already applied; do not rerun it blindly.
- Run the static check then browser E2E including role-negative tests. Report gaps and unverified cases without claiming success.
- If you commit/push, use small reviewed changes, then confirm GitHub Pages deploy and update `docs/CODEX_QA.md`.

## Code Review Rules

### CMS content integrity
- Flag any path that silently discards unsaved edits when navigating Site, Recruitment, People, Activities or posts. After a failed or conflicted save, keep the exact local input and do not imply success. A slow response must not clobber newer form input.
- Multi-admin writes to JSON settings must check the loaded `updated_at` version. Affected-row count of zero is a conflict, not a successful save. People/Activities currently have no version column; do not claim those cross-admin conflicts are protected.

### Supabase and user data boundaries
- Public/anonymous users may read only deliberately published content. Admin writes must be constrained by database RLS and `sfc_private.is_superadmin()`, never by UI state alone. A public `sfc-media` bucket may hold blank application templates and published reports, never completed applications.
- Mock Supabase tests and read-only catalog inspection do not prove live Auth/RLS/Storage enforcement. Never test destructive writes against the real SFC project without explicit approval.

### Review scope and evidence
- Focus on reproducible P0/P1 defects affecting data integrity, unauthorized access, publication visibility or persistent user content; attach the failing path or test. Keep v2.8.4's approved layout, photos, About copy, Research DEMO disclosure, animations and footer logo unchanged.
- Code review must not merge to `main`, deploy GitHub Pages, or make production DB changes. Production security verification is an explicit separate gate.

## v3.x development handoff

Read [v3.x roadmap](docs/V3_ROADMAP.md), [Studio UX specification](docs/STUDIO_UX_ROADMAP.md), and [v3.0 preflight](docs/V3.0_PREFLIGHT.md) before starting v3.x. These contain historical plans and remaining requirements; use the current baseline for delivered functions and actual test evidence. Keep code approval and content-publication approval separate; public GitHub branches must not contain unapproved reports or private files. Prioritize storage visibility and live authorization gates before first publication.

For the approved Research Importer track, read [RI roadmap](docs/RESEARCH_IMPORTER_ROADMAP.md) and [report-independent preparation plan](docs/V3.0_PREPARATION_PLAN.md). Imports must be validated, allowlisted and draft-only; treat source documents as untrusted data. No AI API, private-file transmission, paid configuration or live backend changes without separate approval. Implement and test using synthetic fixtures before real report intake.

See [developer access, login and Studio guide](docs/DEVELOPER_ACCESS_AND_STUDIO_GUIDE.md). The owner role UI and SQL candidate are merged; SQL is unapplied and actual accounts deferred. Do not bypass the current three-superadmin model or create production accounts without explicit approval and verified RLS. Match login header to the public site; preserve public access without login.

## Ownership and handover rules (2026-12-02)

Read [Ownership & Handover](docs/OWNERSHIP_AND_HANDOVER_ROADMAP.md). Keep code portable across GitHub owners, Pages base paths and custom domains; preserve public URLs where feasible. Separate infrastructure ownership, developer access and Studio operator roles. Do not assume a personal email, account, paid subscription or AI API is a permanent runtime dependency. Never expose credentials or private backups in public repos/CI. Ownership transfer, organization creation, invitations, DNS, Auth config, paid settings, credential rotation, live backup/restore and production mutations require separate approval. H0–H4 are planned only; do not initiate audit, implementation or transfers from this documentation update.

## Performance and efficiency rules (2026-12-02)

Read [Performance & Efficiency](docs/PERFORMANCE_AND_EFFICIENCY_ROADMAP.md). PERF0–PERF4 are planned, NOT STARTED; even the formal PERF0 measurement is deferred until actual report receipt or developer consultation (2026-12-09) and scope confirmation. Do not optimize based solely on file counts, source sizes, a single run or Home-only coverage. Preserve approved photos, typography, seven motion signatures, existing functionality, accessibility and publication/authorization guards. Measure repeated cold/warm desktop/mobile runs, all relevant states and data sizes; separate lab and field metrics. Compare hosting alternatives on identical code and code changes on identical hosting. Remove only evidence-backed unused code, keep source readable, avoid broad refactor or framework migration without separate approval. Maintain full existing static/browser regression and explicit merge/production-change gates.

## Current execution plan (2026-12-02)
Read [CURRENT_BASELINE.md](docs/CURRENT_BASELINE.md) and [V3_READINESS_PLAN.md](docs/V3_READINESS_PLAN.md) first. R0–R8 and Preflight merged; functional baseline 2887fb12e987c5922f498e84d872605ce92bb5fa (PR #22), 100 mock cases, post-merge CI and Pages workflow SUCCESS. Separate security review and direct HTTP/live Auth/RLS/Storage verification remain open. Next: await report and separately approved real-data/authorization gates in [v3.0 release preparation](docs/V3_RELEASE_PREPARATION.md); H0/H1 and PERF0–PERF4 await report receipt or developer consultation and separate start/scope approval. Current freeze is documentation-only. Implement each package in separate reviewed branches, update baseline with SHA/QA/limitations. Do not implement real content or production account/migration/API/paid changes without separate approval. Only synthetic network-isolated review pages may be exposed; noindex and exclude from sitemap. Do not claim real security or Pages verification from mock results.

## Approved Research Publishing Harness execution (2026-12-03)

Read [RH-A–RH-F execution roadmap](docs/RESEARCH_HARNESS_EXECUTION_ROADMAP.md) before editing Research, Studio, or Importer. A real first report has arrived, but its shape is NOT a required template for subsequent research. Prioritize RH-A validation of draft [PR #27](https://github.com/pchjesus/sfc-website/pull/27) on its separate feature branch; subsequent RH-B/C/D/E/F are staged, not merged or released. Keep evidence, methods, caveats, source dates and the research author's interpretation intact; do not hallucinate charts, causal relationships or numbers. Preserve existing RI 0.1, Studio PDF upload/public Reader, save and publication review. No silent truncation: invalid or over-limit rich blocks must be detectable and corrected. Public mock fixtures must be entirely synthetic, no original report/author/private editorial JSON. The roadmap document is approved to main, **not feature-code merge, actual publication, Auth/RLS/Storage migration, domain or paid API**. All feature changes require QA, user review, and separate explicit main approval. H/PERF retain independent execution approvals.

## Research Harness work rules (2026-12-03 roadmap)

Before modifying Research/Studio rendering, read [RH-A–RH-F execution plan](docs/RESEARCH_HARNESS_V3_PLAN.md). The first real PDF is a test case and not a mandatory article template. Do not silently truncate article, tables or charts; report invalid inputs and preserve author work. Keep source evidence distinct from AI suggestions, run actual Reader/Studio tests, and preserve RI JSON 0.1 and existing R0–R8 functionality. The RH-A–RH-F feature PRs (#27, #30, #31, #32) and Reader UI PR #33 were explicitly approved by the owner and merged to main on 2026-12-03. Future feature PRs still require separate regression QA and owner approval. No unapproved real PDFs/manuscripts in public source/CI; no actual production Auth/RLS/Storage, domain, account or publication changes.

## Post-RH baseline and next work (2026-12-03)

Current code baseline: main merge commit `3ca885b7f65140683bc5db255745beaec1376863`. The next editor improvement is [issue #35](https://github.com/pchjesus/sfc-website/issues/35): simplify Studio tables and charts without new heavy frameworks, data loss or unauthorized DB changes (RH-C follow-up, v3.2 prelaunch UX). Real GS report verification, publication rights, production Auth/RLS/Storage tests, H0/PERF0 field audits and eventual organizational handover remain separately gated. Existing QA/mock results never authorize actual publication or private PDF upload.

## NAV discoverability execution (2026-12-04)

Read [NAV discovery roadmap](docs/NAV_DISCOVERY_ROADMAP.md) before changing the public header, Home Hero or responsive menu. The society chair requested Korean-first menu labels, direct Home entry points and less dominant mobile photography. Preserve all seven routes, approved hero photos, academic affiliation, page signatures/motion, reader disclosure and public anonymous access. Test 360/390/768/1440px, Escape/keyboard and reduced motion; keep user-facing navigation changes separate from RH-C Studio B+ work and from actual content-publication authorization. The NAV work has explicit owner authorization for QA and main/Pages release only if checks pass.


## Approved NAV-5–NAV-8 follow-up (2026-12-04)

The owner authorized a roadmap-first, code-second release following the society chair's second review. Preserve cinematic Home Hero identity, all routes, approved imagery, Korean navigation, four shortcuts and user-triggered functional feedback; remove repetitive page-entry/scroll choreography and redundant Home marketing blocks. Favor a readable, immediate first paint on interior tabs, no automatic replay on repeat visits, and a compact Home with one clearly disclosed sample or real featured report and genuine published updates when present. Maintain CMS live research placeholders/links, honest DEMO labeling, accessibility and reduced-motion behavior. Update superseded v2.8 motion tests with stronger interaction/behavior verification; do not silently weaken existing auth/editor/Reader/route regression. Separate roadmap PR from patch PR and record both SHA and CI/Pages results.
