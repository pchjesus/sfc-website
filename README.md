# SFC Official Website

**2026-12-21 운영 RPC 완료 (#72):** 병합 전 main `15b18f7`(#74 및 후속 공개 Research 수정 포함). 검증 SQL blob `1616988528a2d05429940b174bca8a0b08ff0190` 운영 설치, 실제 JWT strict 8/8 PASS(실패·부분·미실행 0), 동일 미만료 JWT 권한 회수 및 로그아웃 전후 거부, 실제 자연 만료, private schema 차단, RPC/직접 SQL `27,908,817 bytes` 일치(3/3 DB). 임시 계정·세션·refresh token 0, 기존 관리자 및 Auth 각 1명, 기존 RLS/ACL/DEFAULT PRIVILEGES 보존, 신규 Advisor 경고 0(기존 유출 비밀번호 보호 WARN 1). 소유자 Studio 두 게이지 정상 확인 및 전용 Secret key 폐기·Codex HTTP 시크릿 제거 보고 완료. 공식 Dashboard Usage 수치는 별도 미확인. D4 미적용, #73 별도 검증·승인; 기타 RP-5C·MFA/복구·격리 복원·v3.1~3.4/PERF2·3/H0~H4 유지. 아래 과거 미적용/미검증 상태는 당시 이력이다. [운영 완료 기록](docs/RPC_PRODUCTION_VALIDATION_2026-12-21.md).

**2026-12-21 v3.0.2 통합 검증 기준:** #69 문서 PR은 main `379ee5b`에 병합됐다. #70 안정화 후보 `c69494b`의 [필수 CI 17종](https://github.com/pchjesus/sfc-website/actions/runs/50661992970) 및 [Preview QA](https://github.com/pchjesus/sfc-website/actions/runs/50661993051)는 SUCCESS. 수동 용량 조회, 완전/부분/오류 구분, 수정 이력 포함 참조 보호와 읽기 전용 정리 권고를 구현했다. 통합 후보는 별도 CI 및 Pages 배포 확인으로 운영 여부를 판정한다. 운영 RPC 설치 및 실 JWT 6가지 시험은 NOT RUN이며 별도 승인 필요; MFA·RP-5C·백업/복원 잔여 및 v3.1~3.4/PERF2/3 계획 유지. 자동 삭제 없음.

**2026-12-21 운영 기준 — v3.0 공식 출시 및 v3.0.1 통합 완료:** [출시·패치 기록](docs/V3_LAUNCH_RECORD_2026-12-20.md) 우선. 기능 기준 main `7dcf56df48ca3857fbf4100cb65402bdb59c348e`, #66/#67/#68 MERGED, #68 최종 후보 CI/Preview SUCCESS, [Pages #50655123530](https://github.com/pchjesus/sfc-website/actions/runs/50655123530) SUCCESS; [병합 후 CI #50655125058](https://github.com/pchjesus/sfc-website/actions/runs/50655125058) SUCCESS. Reader 타이포그래피/부제 분리, 기본 임시 세션의 홈페이지 이동 로그아웃(로그인 유지 선택 시 유지), 공개 7탭/Reader 스크롤 진행선, Studio 계정 관리 용량 안내 적용. 첫 선행 연구 1건 및 PDF 발행 완료. RP-4/L4~L6 수용·발행은 출시 기록 기준; RP-5A/C는 일부 완료, MFA·비관리자 JWT·권한 회수·격리 복원 잔여. 당시 운영본은 용량 안내만 제공했으며 #70 통합 검증은 상단 기준을 따른다. PERF1 실배포 측정 완료, PERF2/3 v3.1+ 이관. 실제 운영진/교육/모집 등록·사진 컬럼·도메인 선택 별도 승인. 아래 출시 전 기록·SHA·미착수/차단 표기는 당시 이력이며 현황은 본 기준과 live HEAD 우선.

**2026-12-19 Boyacto 실자료 추가 발견사항 — 최신 실행 기준:** [Research Harness 출시 전 보완 RP-4H1~H6](docs/RESEARCH_HARNESS_HARDENING_ROADMAP_2026-12-19.md). 이전 #56 자동 검수 보고는 유효한 역사적 증거이나 RP-4 최종 수용을 보류한다. 기존 #54 기준선/세로 막대/muted 및 #55 편집 안전성은 유지·재검증, 신규 결함은 재현 후 최소 수정. 숫자·표·파서 안전, 저자/권리와 검토 근거 보존/발행 게이트를 출시 전 필수로 추가하고 문서 표현·목차·그래프 확장은 선별 시행. 비공개 검수 자료는 저장소/Pages/Actions에 올리지 않는다. RP-5A/C 보안 게이트와 PERF1 우선순위는 유지·병행 가능; 실제 구현 및 운영 변경·공식 발행은 별도 승인. 이 문서 반영은 개발 착수/통과가 아니다.

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](docs/RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 후속 출시 준비 통합:** [Boyacto 선별 통합·검수 기준](docs/LAUNCH_READINESS_INTEGRATION_2026-12-19.md) 우선. 최신 RP-3 main `ae2db0e` 기반으로 People 공개 사진 등록/철회 UX·저장 충돌·파일 확인 기록, Studio TSV/서식/undo, 읽기 전용 공개 권한 감시 및 도메인 URL 일치 도구를 통합한다. 코드 후보와 CI/병합/배포 상태는 live HEAD에서 확인. 실제 photo_url migration/사진 공개, Auth 가입 차단·최초 관리자/MFA, DB/Storage 실권한 및 DNS 변경은 미실행·개별 승인. RP-4 원문/JSON/사용자 시안 수용 및 RP-5A/B/C·L0~L6 유지. 원본 PDF 한정 예외 외 실제 검수 자료 공개 금지.

**2026-12-19 #51/#54 후속 실행 기준:** [RP-3 수정·RP-4 수용 인수인계](docs/RP3_RP4_REVIEW_HANDOFF.md). #51 `a09b7ab` 문서 검수 및 CI SUCCESS, main `670d22c`에 병합; Antigravity의 RP-1/2 7/7 자동 검수 보고는 기록으로 수용하되 비공개 원문/JSON 전수 대조와 사용자 시각 수용은 PENDING. #54는 기준선·비강조 범용 기능 및 리뷰 보완 후보(명시적 기준선 문법, 하위 호환, 축·접근성·편집/저장 회귀); 실제 병합/배포·CI 상태는 live 확인. RP-4 4/4는 Antigravity 보고, 상세 실자료 증거/사용자 통합 시안 검수 대기. 다음 작업은 RP-4 수용 및 RP-5A/B/C 운영 준비(개별 승인), RP-6 발행 별도 승인. 이전 Antigravity 대기 지침은 이 사용자 승인 범위의 검수/수정/병합을 막지 않으며, 추가 개발·운영 변경을 자동 승인하지 않는다.

**Development handoff (2026-12-19):** [Documentation map](docs/DOCUMENTATION_INDEX.md). The owner is continuing the RP-1/2 review and subsequent work in Antigravity; PR #51 remains Draft at the last verified HEAD. Do not duplicate that work. Review new PRs and CI on the owner's return; no production changes are implied.

**2026-12-19 후속 기준 — 보안 자문·실자료 진행 최신화:** [RP-5 운영 보안·도메인 실행 명세](docs/RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) 우선 적용. main `bb4a7ae` CI/Pages SUCCESS, Draft [#51](https://github.com/pchjesus/sfc-website/pull/51) `ee0a0cc` CI/preview SUCCESS, RP-1/2 자동 검수 보고 완료·최종 수용 대기(비공개 JSON/화면·원문 대조·저장 복구 확인 필요). 운영 DB 읽기 전용 예비 확인: CMS RLS 6/6, Auth/관리자/게시물/미디어 0, sfc-media public, photo_url 없음, 보안 advisor warning 이상 0. main 보호/Rulesets 없음. 자문상 공개 가입 활성은 독립 미확인. RP-5A(가입·MFA·초대/allowlist·main 보호·파일 정책), RP-5B(H0/PERF0), RP-5C(실 JWT/RLS/Storage/복구·독립 보안), 선택적 H1/H2-D(도메인)를 구분. 운영 설정 및 도메인 변경, 실제 발행·PR #51 병합은 이 문서 승인 범위 밖.

**2026-12-19 후속 승인 — 원본 참고자료 예외:** 사용자 공개 저장소 등록 승인에 따라 첫 번째 16페이지 최종 결과보고서 1부만 [GitHub 참고 원본 PDF](https://github.com/pchjesus/sfc-website/blob/a21cde97798466f6988f26ae63b88aa9eac0c01e/reference/research/study-sangsaeng-plus-final-report.pdf)에 보관한다. 브랜치 `reference/pre-foundation-report`, 경로 `reference/research/study-sangsaeng-plus-final-report.pdf`, 원본 Git blob `2a5014353093058eb1bc590e5430e3ef5769b1c2`, SHA-256 `62fd387ef8cb1f86005f5653ead51174dbb011204a083650d57615edc64e5388` (833,853 bytes). 이 파일은 공개 저장소에서 접근 가능하나 Pages 배포 브랜치 main에는 넣지 않는다. 기존 비공개 원본 금지 규칙의 **이 파일 한정 예외**이며, 다른 제출본·검수 JSON·개인정보·미승인 자료는 여전히 공개 금지. 공식 홈페이지 Research 발행, Supabase 등록, L0~L6 및 공동저자/프로그램 권리 확인은 별개이며 RP 구현 착수도 미승인. 다음 작업자는 위 고정 링크에서 원본을 얻어 해시를 확인할 수 있다.

**Latest publication plan (2026-12-19):** [RP-1–RP-6 pre-foundation research publication](docs/PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md). Two editions of one pre-foundation study were supplied privately; publish one web article and one approved original PDF, clearly attributed to its original program, not an SFC research achievement after foundation. v3.0 launch remains gated by L0–L6; no execution, external transmission, production data or publication authorized by this docs-only update.

## Historical development baseline — 2026-12-19 (pre-launch; superseded by current status above)

**Architecture decision:** Keep **GitHub Pages** for the static website + editorial Studio, and **Supabase PostgreSQL / Auth / Storage** as the backend. Store publication metadata and people records in PostgreSQL, approved research PDFs and people portraits in Supabase Storage (not GitHub). **Do not pursue Cloudflare migration**. Optional domain candidate: `www.sfc-research.co.kr` (not registered/connected; no DNS change).

The latest confirmed application baseline before this documentation-only release is `main` **`f86b2ac3`** ([CI](https://github.com/pchjesus/sfc-website/actions/runs/50438400077) / [Pages](https://github.com/pchjesus/sfc-website/actions/runs/50438398969) PASS).
R0–R8 + Research Harness + NAV-10 + [Studio B++ #45](https://github.com/pchjesus/sfc-website/pull/45) + [People photo presentation #47](https://github.com/pchjesus/sfc-website/pull/47) are deployed **as code**, but the first genuine research report has **not** passed content/security/publication gates. Live Auth/JWT/RLS/Storage testing, researcher approval, actual PDF-number/source validation and first official publication are still outstanding. People portrait upload, production `photo_url` migration and actual portrait publication are not enabled; image copy deterrence is not DRM.

**Next-step canonical documents:** [Release baseline & launch checklist](docs/RELEASE_BASELINE_2026-12-19.md) · [Current code/QA](docs/CURRENT_BASELINE.md) · [v3.x roadmap](docs/V3_ROADMAP.md) · [L0–L6 release gates](docs/V3_RELEASE_PREPARATION.md) · [Research PDF→JSON validation](docs/RESEARCH_PIPELINE_NEXT_STEPS.md).

**Continue in a new chat:** [Next chat development handoff](docs/NEXT_CHAT_HANDOFF.md). Read the latest repository `main` and Actions status before relying on historical SHAs.


**Sangmyung Financial Club (SFC)** — public research and recruitment website + private editorial Studio.

- Public website: https://pchjesus.github.io/sfc-website/
- Login / Studio: https://pchjesus.github.io/sfc-website/admin.html
- Supabase backend: dedicated SFC project `nnoicikkennbihjdoivt` in Seoul (`ap-northeast-2`)
- Architecture: framework-free GitHub Pages static HTML/CSS/JS + Supabase Auth/PostgreSQL/Storage

### Historical implementation notes
Material below describes earlier v2.x/D3.1 milestones. References to old SHAs or unfinished work are historical and **do not supersede the 2026-12-19 release baseline**.

## Integrated 2.0 release

**Everyone can browse the site and download official blank application forms without login.** A small LOGIN link is located only in the top-right header. There are no ordinary member accounts, administrator roles, comments or community features.

**Superadmins (maximum three)** are approved by the Supabase database allowlist. Only superadmins can access Studio, write/edit/publish/unpublish/schedule/trash/restore posts, manage files, change public content and add/remove fellow superadmins.

Studio includes:
- **Posts:** public notice, activity and research reports; research tags, company, author, method, limitations, PDF attachment
- **Drafts:** immediate in-tab sessionStorage recovery and debounced server autosave for valid draft content
- **Publication:** scheduled release based on UTC timestamps using PostgreSQL public visibility rules, no cron needed
- **Safety:** revision history captured by database trigger; trash, restore and permanent delete
- **Site content:** home hero intro, About intro, program description, official contact email
- **People / Activities:** managed structured lists replace illustrative placeholders when populated
- **Recruitment:** status, start/end date, audience, meeting details, application instructions; admin upload of blank PDF and optional editable DOCX application forms; public preview modal and download
- **Access:** superadmin allowlist management via existing Supabase Auth email (verify ownership first; current DB guard is legacy; D1 candidate explicitly enforces verified email); maximum three enforced in serialized DB trigger
- **Content export:** download JSON with posts, revisions, settings, people, sessions and superadmin list; does not include original media files or Auth credentials

The published Research/Updates feed uses database RLS to expose **only published, nontrashed, released posts**. Existing demo reports stay labeled as SAMPLE and are hidden once actual public research is present. No real SFC report, official member bio, application form or dates have been fabricated.

## Run verification

```bash
npm test
# no package installation required
```

Read [docs/CODEX_QA.md](docs/CODEX_QA.md) for browser and Supabase security integration tests. [AGENTS.md](AGENTS.md) is a concise Codex guide.

## Supabase activation (first account)

The dedicated project and migrations are already set up. **The last read-only inspection found zero Auth users. Account creation is currently deferred. Developer activation requires a separate reviewed migration and staging gate; the following is the legacy first operational admin procedure, not a developer bootstrap.** To activate the editor:

1. Create or invite the real initial user in [Supabase Authentication → Users](https://supabase.com/dashboard/project/nnoicikkennbihjdoivt/auth/users). Confirm the email and set a strong private password.
2. Disable open public signups in Supabase Auth settings. Set `https://pchjesus.github.io/sfc-website/admin.html` as a password recovery redirect URL.
3. In the project's SQL Editor only, approve the first trusted superadmin by actual Auth email:
   ```sql
   insert into public.cms_admins(user_id)
   select id from auth.users
   where lower(email) = lower('YOU@EXAMPLE.COM')
     and email_confirmed_at is not null;
   ```
4. Sign in to Studio. Additional superadmins can then be approved through the **계정 관리** tab after their Auth accounts exist.

**Never commit service_role / secret keys, a password or user token.** `js/cms-config.js` only contains a public project URL and publishable API key. Backend RLS is the source of permission enforcement, not the Studio UI.

## Implementation notes

- Migrations already applied to this project (in order):
  `sql/sfc-cms.sql` → `sql/sfc-roles-v1.4.sql` → `sql/sfc-integrated-2.0.sql`.
  Do **not** blindly reapply historical migrations.
- Site is deployed from `main` root via GitHub Pages. A Pages success confirms static distribution, **not** that live Auth and uploads were tested.
- Scheduled published posts become visible when `scheduled_at <= now()`, including on anonymous sessions; times are entered in browser local time and stored as ISO UTC.
- PostgreSQL post revisions capture every save including automatic draft saves. The visible editor can restore a snapshot into its unsaved form, then the superadmin explicitly saves.
- Uploaded files in `sfc-media` are public. Only upload blank recruitment templates and public research attachments. Deleting posts/settings does not garbage-collect old public files automatically.
- **Per-post social sharing cards and search indexing are limited by hash-based routing**; the root has generic Open Graph metadata, robots.txt and sitemap.xml.
- Production backup/restore, email deliverability, mobile visual QA, browser E2E, first admin creation and negative authorization tests require a real approved Auth account. See QA handoff.
- Major structural changes (navigation redesign, code, layout) belong in reviewed GitHub/Codex work, not in an authenticated browser-based code editor.

## Code map

```text
index.html             public routes, login link, application preview dialog
admin.html             private editorial Studio
css/site.css           public design system
css/cms-public.css     live post, curriculum, team styling
css/cms.css            Studio styling
js/site.js             legacy navigation, slides, demo fallback
js/cms-config.js       public-only Supabase connection
js/cms-core.js         safe formatting, client setup and shared helpers
js/cms-public.js       published posts, site settings, public content, recruitment
js/cms-admin.js        superadmin sign-in, posts, history, trash, schedules, uploads
js/cms-studio.js       site/people/sessions/recruitment/access editors
sql/                   applied migration snapshots (not to be rerun blindly)
tests/static-check.mjs dependency-free source validation
docs/CODEX_QA.md       browser integration and security QA matrix
AGENTS.md              Codex instructions
```


## Motion & interaction (v2.3)

The public UI now shares `js/motion.js` and `css/motion.css` for contextual
entrances, keyed filter transitions, layout changes, smooth disclosures,
stable CTA states, modal transitions, hero pause/progress and reduced motion.
Codex's editor and responsive fixes are retained. Run `npm test` and
`python3 tests/browser-check.py` (Playwright Chromium required) for regressions.
See [Codex QA handoff](docs/CODEX_QA.md) for mock-versus-live scope.

### v2.3.1 motion refinement
Longer editorial entrances and symmetric filter dissolves, balanced three-button hero controls (active button toggles autoplay), matching progress track and contrasting Recruitment CTA. See QA report for timings and tests.

### v2.3.2 balanced motion
Most transition durations are now 1.5–2 times the v2.3 baseline; unchanged hero dwell time and symmetric filter transitions. Custom domain not yet configured.

### v2.3.3
Fine adjustment of animation durations toward 1.3–1.8 times v2.3 baseline; previous v2.3.2 static and Chromium checks passed. No new About content or data changes.

### v2.4.1: polished editorial copy and responsive rhythm

Home and About copy is grouped by meaning on wider screens, with natural wrapping on mobile. A shared editorial stylesheet also adjusts Research, Activities, People, Recruitment, Updates and published article body copy. The 2027 learning plan remains explicitly planned; the Supabase and administrator schema are unchanged.

### v2.4.2 — approved About copy
The About introduction, study-stage descriptions and closing invitation now match the editorially approved Korean line groups. Desktop grouping is responsive; mobile copy flows naturally. The public CMS preserves manual grouping for the same About intro text and permits custom Studio text to replace it. No database changes.

## v2.5–v2.6 integrated preview branch
The proposed visual story, unified Research Archive/Reader and safer Studio authoring improvements live exclusively in `preview/sfc-v2.5-v2.6-integrated`. Review [branch preview guide](docs/INTEGRATED_PREVIEW_V2.6.md). Do not merge without approval.

### People & Recruitment preview (v2.6.5)
A standalone branch \`preview/sfc-people-recruitment-v2.6.5\` introduces visible-by-default People role/profile cards, four always-readable Recruitment process steps, and a status-driven application CTA. Approval and live CMS/Auth checks are required before merging into main. See \`docs/PEOPLE_RECRUITMENT_PREVIEW.md\` for test cases and restrictions.
