# SFC v3.x — 개발 로드맵

> **최신 현황 단일 원본(SSOT):** [`docs/STATUS.md`](STATUS.md)를 확인하세요. 이 파일은 v3.x 장기 로드맵 참고용이며 운영 상태 문단을 중복 복사하지 않습니다.

<a id="next-scope"></a>
## 후속 개발 범위

- Boyacto는 사용자의 새 개선안이 도착할 때까지 보류한다. 기존 자문 재검토는 종료했다.
- 모집은 네이버 폼을 사용한다. 주소 확정 후 Recruitment에 연결한다. 자체 온라인 지원 시스템은 현재 개발하지 않으며 서비스 운영 후 필요성이 확인될 때 검토한다.
- 운영진·교육과정·모집 실데이터는 사용자 전달과 공개 승인을 모두 받은 뒤 반영한다.
- GitHub Pages + Supabase를 유지하며 Cloudflare 이전 계획은 없다. MFA 신규 적용, 정기 백업, 계정 복구 체계는 후속 운영 과제다. D4는 [운영 활성화 및 실사용 수용 완료](CURRENT_BASELINE.md#d4-status). 소유자 승인으로 전체 논리 백업·격리 복원·임시 JWT 재시험 게이트를 면제했다. 기존 검증을 재사용하며 실제 규모와 위험에 비례하여 검증한다. 별도 요청 없이는 해당 절차를 자동 추가하지 않는다. 실제 콘텐츠 및 운영 피드백 개선을 우선한다.
- v3.1 Research Library → v3.2 Editorial Operations → v3.3 Society Identity → v3.4 Public Reach 순서를 유지한다. RI, PERF0~4, H0~H4는 병행한다.

**2026-12-21 D4 통합 준비 (#73):** #72의 운영 RPC strict 8/8 및 시험 계정 원복은 완료(병합 여부는 live PR 확인). [D4 적용·원복 절차](D4_DEVELOPER_ACTIVATION_RUNBOOK.md) 및 격리 검증 후보 통합. 운영 D4 SQL 및 실제 역할 이전은 NOT RUN. 첫 실제 운영진의 verified Auth·정상 Studio/RPC 접근, 기존 소유자 보존·MFA/복구·백업·롤백 준비와 별도 운영 승인이 필요하다. #72 RPC/검증 도구를 재설치하거나 변경하지 않는다. 최신 통합 HEAD CI 및 Preview QA 확인 후 코드 병합 가능 여부 판정.

**2026-12-21 운영 RPC 완료 (#72):** 병합 전 main `15b18f7`(#74 및 후속 공개 Research 수정 포함). 검증 SQL blob `1616988528a2d05429940b174bca8a0b08ff0190` 운영 설치, 실제 JWT strict 8/8 PASS(실패·부분·미실행 0), 동일 미만료 JWT 권한 회수 및 로그아웃 전후 거부, 실제 자연 만료, private schema 차단, RPC/직접 SQL `27,908,817 bytes` 일치(3/3 DB). 임시 계정·세션·refresh token 0, 기존 관리자 및 Auth 각 1명, 기존 RLS/ACL/DEFAULT PRIVILEGES 보존, 신규 Advisor 경고 0(기존 유출 비밀번호 보호 WARN 1). 소유자 Studio 두 게이지 정상 확인 및 전용 Secret key 폐기·Codex HTTP 시크릿 제거 보고 완료. 공식 Dashboard Usage 수치는 별도 미확인. D4 미적용, #73 별도 검증·승인; 기타 RP-5C·MFA/복구·격리 복원·v3.1~3.4/PERF2·3/H0~H4 유지. 아래 과거 미적용/미검증 상태는 당시 이력이다. [운영 완료 기록](RPC_PRODUCTION_VALIDATION_2026-12-21.md).

**2026-12-21 v3.0.3 라이브 (`main` `34595d0`) · PR #72 운영 RPC 최종 안정화 (운영 미적용):** PR #69(`379ee5b`)·#70(`7726a9f`, v3.0.2 용량 모니터)·#71(`34595d0`, v3.0.3 Studio UI 개편, [CI #50668253512](https://github.com/pchjesus/sfc-website/actions/runs/50668253512)·[Pages #50668252086](https://github.com/pchjesus/sfc-website/actions/runs/50668252086) SUCCESS) 배포 완료. PR #72(`feat/v3.0.2-production-rpc-readiness`)에서 독립 검수 P1-01~03(`service_role` 명시적 ACL 회수 + `aclexplode` fail-closed 검사, strict/partial JWT 게이트, 권한 회수·로그아웃 전후 동일 JWT 상태 전환 검증) 및 P2(로컬 Docker `127.0.0.1`·난수·cleanup, HTTP 타임아웃·리다이렉트 차단·비밀정보 미출력, 15개 적용 전 게이트 Runbook) 보완 및 격리 PG 17.12 10종 + 로컬 GoTrue/PostgREST strict 6사례 PASS. **운영 SQL 적용 및 실운영 JWT 6사례 시험은 `NOT RUN`**(재검수·별도 승인 대기). 기존 **RP-5C 잔여 보안·MFA/복구·백업/격리 복원·v3.1 Research Library·v3.2 Editorial Operations·v3.3 Society Identity·v3.4 Public Reach·PERF2/3·H0~H4** 로드맵 유지.

**2026-12-21 v3.0.2 통합 검증 기준:** #69 문서 PR은 main `379ee5b`에 병합됐다. #70 안정화 후보 `c69494b`의 [필수 CI 17종](https://github.com/pchjesus/sfc-website/actions/runs/50661992970) 및 [Preview QA](https://github.com/pchjesus/sfc-website/actions/runs/50661993051)는 SUCCESS. 수동 용량 조회, 완전/부분/오류 구분, 수정 이력 포함 참조 보호와 읽기 전용 정리 권고를 구현했다. 통합 후보는 별도 CI 및 Pages 배포 확인으로 운영 여부를 판정한다. 운영 RPC 설치 및 실 JWT 6가지 시험은 NOT RUN이며 별도 승인 필요; MFA·RP-5C·백업/복원 잔여 및 v3.1~3.4/PERF2/3 계획 유지. 자동 삭제 없음.

**2026-12-21 운영 기준 — v3.0 공식 출시 및 v3.0.1 통합 완료:** [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) 우선. 기능 기준 main `7dcf56df48ca3857fbf4100cb65402bdb59c348e`, #66/#67/#68 MERGED, #68 최종 후보 CI/Preview SUCCESS, [Pages #50655123530](https://github.com/pchjesus/sfc-website/actions/runs/50655123530) SUCCESS; [병합 후 CI #50655125058](https://github.com/pchjesus/sfc-website/actions/runs/50655125058) SUCCESS. Reader 타이포그래피/부제 분리, 기본 임시 세션의 홈페이지 이동 로그아웃(로그인 유지 선택 시 유지), 공개 7탭/Reader 스크롤 진행선, Studio 계정 관리 용량 안내 적용. 첫 선행 연구 1건 및 PDF 발행 완료. RP-4/L4~L6 수용·발행은 출시 기록 기준; RP-5A/C는 일부 완료, MFA·비관리자 JWT·권한 회수·격리 복원 잔여. 당시 운영본은 용량 안내만 제공했으며 #70 통합 검증은 상단 기준을 따른다. PERF1 실배포 측정 완료, PERF2/3 v3.1+ 이관. 실제 운영진/교육/모집 등록·사진 컬럼·도메인 선택 별도 승인. 아래 출시 전 기록·SHA·미착수/차단 표기는 당시 이력이며 현황은 본 기준과 live HEAD 우선.

**2026-12-20 v3.0 공식 출시 완료 (`main` `c45e3de`):** 첫 창립 전 선행 연구 공식 발행 및 실운영 익명 검증 6/6 PASS ([v3.0 공식 출시 기록](V3_LAUNCH_RECORD_2026-12-20.md)). 이제 다음 이정표는 **v3.0.1(Reader 타이포그래피 다듬기·운영 데이터 등록·MFA)** 및 **v3.1~v3.4(Library·서버 검수·실사진·SEO/도메인)**로 전환한다.

**2026-12-20 v3.0 출시 전 기준선 최신화:** `main` `dca7f5c` ([CI #50586786174](https://github.com/pchjesus/sfc-website/actions/runs/50586786174) 17종 Playwright SUCCESS, [Pages #50586784773](https://github.com/pchjesus/sfc-website/actions/runs/50586784773) SUCCESS). PR #58(RP-4H2)·#59(RP-4H3)·#60(PERF1)·#61(RP-4H4 선별) **코드 구현·합성 테스트·배포 완료**. 실배포 PERF1 5회 공식 재측정 완료(모바일 Cold LCP `6,272ms` → `2,544ms`, -59.4%; PERF2/3은 v3.1+ 이관). 비공개 `dca7f5c` 격리 RP-4H5 7/7 PASS 보고, **사용자 최종 수용(L5) PENDING**. 출시 차단 잔여: RP-5A(공개 가입 차단 `FAIL` P0 · 최초 관리자 SQL bootstrap·MFA · `main` 보호 P1) → RP-5C(실 3역할 JWT/RLS/Storage/복구 L3) → RP-6(L4 권리·L6 발행). v3.1~3.4 후속 로드맵(Library, 서버 검수 강제 v3.2, 실사진 운영 v3.3, SEO/WCAG v3.4) 유지.

**2026-12-19 Boyacto 실자료 추가 발견사항 — 최신 실행 기준:** [Research Harness 출시 전 보완 RP-4H1~H6](RESEARCH_HARNESS_HARDENING_ROADMAP_2026-12-19.md). 이전 #56 자동 검수 보고는 유효한 역사적 증거이나 RP-4 최종 수용을 보류한다. 기존 #54 기준선/세로 막대/muted 및 #55 편집 안전성은 유지·재검증, 신규 결함은 재현 후 최소 수정. 숫자·표·파서 안전, 저자/권리와 검토 근거 보존/발행 게이트를 출시 전 필수로 추가하고 문서 표현·목차·그래프 확장은 선별 시행. 비공개 검수 자료는 저장소/Pages/Actions에 올리지 않는다. RP-5A/C 보안 게이트와 PERF1 우선순위는 유지·병행 가능; 실제 구현 및 운영 변경·공식 발행은 별도 승인. 이 문서 반영은 개발 착수/통과가 아니다.

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 후속 기준 — 보안 자문·실자료 진행 최신화:** [RP-5 운영 보안·도메인 실행 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) 우선 적용. main `bb4a7ae` CI/Pages SUCCESS, Draft [#51](https://github.com/pchjesus/sfc-website/pull/51) `ee0a0cc` CI/preview SUCCESS, RP-1/2 자동 검수 보고 완료·최종 수용 대기(비공개 JSON/화면·원문 대조·저장 복구 확인 필요). 운영 DB 읽기 전용 예비 확인: CMS RLS 6/6, Auth/관리자/게시물/미디어 0, sfc-media public, photo_url 없음, 보안 advisor warning 이상 0. main 보호/Rulesets 없음. 자문상 공개 가입 활성은 독립 미확인. RP-5A(가입·MFA·초대/allowlist·main 보호·파일 정책), RP-5B(H0/PERF0), RP-5C(실 JWT/RLS/Storage/복구·독립 보안), 선택적 H1/H2-D(도메인)를 구분. 운영 설정 및 도메인 변경, 실제 발행·PR #51 병합은 이 문서 승인 범위 밖.

**2026-12-19 후속 승인 — 원본 참고자료 예외:** 사용자 공개 저장소 등록 승인에 따라 첫 번째 16페이지 최종 결과보고서 1부만 [GitHub 참고 원본 PDF](https://github.com/pchjesus/sfc-website/blob/a21cde97798466f6988f26ae63b88aa9eac0c01e/reference/research/study-sangsaeng-plus-final-report.pdf)에 보관한다. 브랜치 `reference/pre-foundation-report`, 경로 `reference/research/study-sangsaeng-plus-final-report.pdf`, 원본 Git blob `2a5014353093058eb1bc590e5430e3ef5769b1c2`, SHA-256 `62fd387ef8cb1f86005f5653ead51174dbb011204a083650d57615edc64e5388` (833,853 bytes). 이 파일은 공개 저장소에서 접근 가능하나 Pages 배포 브랜치 main에는 넣지 않는다. 기존 비공개 원본 금지 규칙의 **이 파일 한정 예외**이며, 다른 제출본·검수 JSON·개인정보·미승인 자료는 여전히 공개 금지. 공식 홈페이지 Research 발행, Supabase 등록, L0~L6 및 공동저자/프로그램 권리 확인은 별개이며 RP 구현 착수도 미승인. 다음 작업자는 위 고정 링크에서 원본을 얻어 해시를 확인할 수 있다.

**2026-12-19 후속 결정:** 실제 동일 연구의 두 PDF 판본을 비공개로 수령했다. 첫 콘텐츠는 SFC 창립 전 스터디상생플러스 선행 연구 사례이며 SFC 자체 연구 실적과 구별한다. [RP-1~RP-6 실행 명세](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md)가 향후 변환·검수·공개 순서의 정본이다. v3.0은 L0~L6를 충족한 선행 연구 공개 및 홈페이지 정식 출시로 정의한다. 실제 자체 연구는 학회 활동 이후 별도 발행한다. 이 문서는 계획 승인만 의미하며 RP-1~RP-6 착수·운영 변경·공개 권리/발행 승인은 아직 아니다.

**최신 실행 순서(2026-12-19):** R0–R8/Research Harness/NAV-10/Studio B++/People 보호 UI 코드·모의 QA·Pages 배포 **완료** → RP-1/2 #51 실자료 자동 검수 보고 → 최종 수용 및 별도 병합 승인 → RP-3/4 → RP-5A 보안 우선 정비 + RP-5B H0/PERF0(승인 후 병행 가능) → RP-5C 실제 Auth/JWT/RLS/Storage·파일/복구·독립 리뷰, 선택적 H1/H2-D 도메인 → 학회 별도 승인 후 **v3.0 선행 연구 공개 및 공식 홈페이지 출시** → 실제 자료·운영 수요에 맞춰 v3.1–v3.4 증분 개발. 코드 배포와 콘텐츠 공식 발행은 구별한다.

- **현행 기준:** 2026-12-19. 작업 전 main `f86b2ac3f913b7cccb95a7cac0e31d674bd5f94c`. [최신 아키텍처·출시 게이트](RELEASE_BASELINE_2026-12-19.md) · [현재 코드와 QA](CURRENT_BASELINE.md) · [출시 전 미비점](V3_RELEASE_PREPARATION.md).
- **인프라 확정:** GitHub Pages 정적 프런트엔드·배포 유지 + Supabase PostgreSQL(메타데이터) / Auth(계정·권한) / Storage(허가된 보고서 PDF·운영진 사진). **Cloudflare 이전/별도 호스팅 비교는 활성 로드맵에서 제외**. 데이터·파일/비공개 자료를 GitHub에 업로드하지 않음.
- **도메인:** `www.sfc-research.co.kr` 후보(구매·DNS/HTTPS·Auth redirect **미실행**); 현 Pages 주소로도 v3.0 첫 공개 가능.
- **주요 완료 PR:** RH-A–F #27/#30–33, NAV-10 #43, [Studio B++ #45](https://github.com/pchjesus/sfc-website/pull/45), [People 보호 #47](https://github.com/pchjesus/sfc-website/pull/47). 사진 실데이터 필드/SQL·Storage 작업/승인과 첫 보고서 실발행은 **미완료**.
- **출시 차단 게이트:** 독립 보안 리뷰, 실제 관리자/비인가 RLS·Storage 파일 URL 테스트, 운영·복구 책임/최종 주소, 실제 보고서 원문·수치·공개허가/Reader 대조 및 발행 승인. H3/H4 전체 조직 이관과 PERF1–4, RI 0.4는 v3.0 출시 필수가 아님.
- **이전 경과:** 아래 2026-11/12 초 PR 상태와 SHA는 역사 기록이며 이 최신화 항목이 우선한다.

## 1. 목표와 불변 원칙

v1.x는 기반, v2.x는 시각 디자인과 안정화, v3.x는 실제 연구 성과와 운영 체계 완성.
기존 framework-free GitHub Pages + Supabase Auth/PostgreSQL/Storage를 재사용한다. 기존 v2.8.4의 7개 탭별 고유 모션, 사진, 상명대학교 로고, 정보 계층, People/Recruitment의 즉시 읽을 수 있는 구조를 보존한다. 승인되지 않은 카피·인물·수치·날짜·보고서를 만들지 않는다. 초기 연구가 적을 때 불필요한 필터/통계/UI를 늘리지 않는다. 일반 방문자는 로그인 없이 공개 자료를 읽으며, 현재 운영 DB는 최대 3인 superadmin 체제. 개발자 1명 별도 역할의 프런트엔드/SQL 후보는 병합했으나 실제 권한 migration과 계정은 보류한다. 복잡한 역할·커뮤니티·실시간 주가·AI 투자추천은 범위 밖.

모든 코드 변경은 별도 브랜치 → 검증 → 소유자 검수 → 명시적 병합 승인 → Pages 검증. 콘텐츠 발행은 코드 배포와 별개로 원본/공개 허가 확인 → 비공개 검수 → 명시적 발행 승인 → 익명 브라우저 확인. 공개 저장소의 브랜치/Actions artifact도 비밀 자료 저장에 사용하지 않는다. 운영 Supabase에 승인 없는 계정 생성, 쓰기, 삭제, DDL, 권한 변경을 금지한다. 기존 마이그레이션을 재실행하지 않는다. 성능 최적화는 실측과 전후 비교를 근거로 하고 파일 수 감소 자체를 목표로 하지 않는다. 승인 디자인·7개 고유 모션·기능·접근성·데이터 공개 안전성 보존. 개인 계정·도메인·유료 구독 의존 최소화, 인프라 소유권/Studio 권한 분리, 데이터 이동성 및 인수인계 문서화를 공통 원칙으로 추가한다. 실제 이관·조직 생성·계정 초대·DNS·요금제·인증 설정 변경은 각각 별도 승인.

## 2. 기준 기능과 확인된 위험

- Research Archive (`js/research-platform.js`): 공개 연구 전환, 제목/기업/산업/저자 검색, 산업 필터, 최신/오래된/제목순, 목록/격자, 6개 페이지네이션, URL 상태 저장, 목록 메타데이터만 조회. Reader (`js/research-reader.js`): 요약, 제목/저자/기업/산업/발행일, 본문, 분석 방법/한계, 자동 목차, PDF 열기/미리보기, 링크 복사.
- Studio (`admin.html`, `js/cms-admin.js`, `js/cms-studio.js`): 자동저장/수동 임시저장, sessionStorage 복구, 예약 발행, 수정 이력, 휴지통, 구조화 사이트/인물/교육과정/모집/계정 편집, JSON 내보내기. 상세 개선은 별도 명세.
- DB: cms_posts, cms_post_revisions, cms_site_settings, cms_people, cms_sessions, cms_admins. 공개 콘텐츠 조회는 RLS; 파일은 공개 sfc-media 버킷.
- v2.9 QA 기록: mock 브라우저 33+8+11+12 시나리오 통과, Codex 1차 P1 2건 수정 후 2차 신규 P0/P1 없음. 당시 RLS/DB grants/Storage 읽기 전용 검사 완료. 실제 인증·CRUD·비인가 토큰·PDF 바이트·계정 복구는 NOT RUN. 당시 Auth 및 CMS 게시물 0건(현재 실측 아님).
- 기존 위험: People/Activities 동시 수정용 version 부재, 고아 파일, JSON만 내보내고 복원/미디어 백업 미비, 해시 주소 공유/검색 제한. P1에서 게시글 draft 저장의 공개 버킷 업로드를 차단했으나 공개 발행 후 기존 직접 파일 URL 접근 및 실패 시 고아 파일 위험은 남는다. 따라서 파일 공개 승인과 게시물 공개는 다른 개념이다.

## 3. 버전별 범위·순서·완료 기준

### v3.0 — Official Website Launch / First Publication
목표: 창립 전 선행 연구 사례 한 편의 검증된 발행과 공식 홈페이지 출시. [RP-1~RP-6](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md)를 실행 명세로 사용하며, 창립 이후 SFC 자체 연구 발행은 별도 콘텐츠 이정표이다. H2에서 소유권·최종 주소·인증·복구 책임자를 결정한다. 자체 도메인 구매 여부 및 실제 이전은 선택 사항이며, 기존 주소로 출시하는 대안도 가능하다. 도메인을 변경하기로 결정하면 실제 운영 계정 활성화 및 검색 등록 전 주소를 확정한다. 기본 SEO 등록은 출시 이후로 앞당길 수 있다. 자료 없이 공식 연구 콘텐츠를 만들거나 스키마를 추측하여 확장하지 않는다.
1. 원본 확보(최종 PDF, 제목, 저자/팀, 원본 작성일, 공개 허가, 가능하면 원본 표/재무모델).
2. 연구 질문, 산업·기업·재무·가치평가(해당 시), 방법, 가정, 결과, 한계, 출처, 페이지 대응, 공개 권한을 분석. 저자의 결론과 편집자/AI의 검토 의견 구분. 임의 수치/근거 금지.
3. 기존 CMS 필드(title/excerpt/body/research_sector/company/author/method/limitations/attachment_url)를 우선 활용. 시스템 발행일과 원본 작성일 구분, 데이터 기준일/연구 유형/참고문헌은 본문부터 검토. 실제 보고서 유형별로 목차를 구성. 원문 PDF가 최종 근거이며 웹은 요약 및 접근성 있는 설명. 표·차트는 원문에 근거하고 페이지·단위·기간을 표시.
4. 격리된 mock/staging에서 Reader/Home/Research/Updates/Studio를 검수. 소수 보고서는 단순 목록 중심. DEMO는 첫 공식 보고서 공개 시 숨김; 연결 실패와 빈 데이터 구분. PDF 20 MiB 제한 및 모바일 대체 열기 검증.
5. 승인된 계정으로 Auth/RLS/Storage 실환경 게이트 수행. 공개 허가된 최종 파일만 공개 버킷에 업로드하며 사전 공개 금지/예약 파일은 비공개 검수 파일 분리 또는 업로드 연기. 미검증·무단 생산 쓰기 금지.
6. 소유자/학회 공개 승인 후 발행, 비로그인 직접 링크 및 PDF 검증. Studio 개선 S0/S1(저장 안전·상태, 작성 흐름) 중 실제 발행을 막는 문제는 먼저 해결.

완료: 원문과 요약의 내용/수치/인용 일치, 공개 허가, 실제 관리자 및 비인가 차단 검증, 임시저장·미리보기·수정·발행·예약·비공개·휴지통 노출 확인, 실제 PDF 열람, DEMO 전환, 기존 7탭 및 모바일 회귀, 소유자 승인. 미검증 항목은 NOT RUN 및 사유를 남기며 운영 발행 차단 항목을 통과로 표시하지 않는다.

### v3.0.1 — 운영 UX 패치 (완료)
#67 Reader 타이포그래피 및 임시 세션 자동 로그아웃, #68 공개 7탭/Reader 공통 진행선 및 Studio 용량 운영 권고. 기능 기준 main `7dcf56d`, 최종 후보 CI 및 Pages 성공. [출시 기록](V3_LAUNCH_RECORD_2026-12-20.md).

### v3.0.2 — 운영 편의·보안 보완 (코드 검증 완료, 통합/운영 확인 분리)
#72 용량 RPC 설치 및 실제 JWT strict 8/8 완료. 자동 삭제 없음. MFA·복구 및 RPC 외 CMS/Storage 경로의 RP-5C 실권한·격리 복원은 별도 검증한다. D4는 #73 통합 후 별도 운영 승인. v3.1~3.4 로드맵 유지.

### v3.1 — Research Library
기존 검색을 확장: 기업/산업 명칭 정규화, 동일 기업/산업/후속 연구 관련 연결, 연도·학기·저자(복수 저자)·연구 유형, 필요한 경우 종목코드/키워드. 관련 보고서는 설명 가능한 규칙, 공개 자료만. 기존 query URL 상태 및 뒤로가기 유지. 페이지네이션과 안정적 정렬, 산업 목록은 이미 400행 단위로 최대 10,000행을 조회하며, 데이터 증가 시 집계/정확한 count/검색 쿼리 비용과 상한 정책을 PERF3에서 검토한다.
UI 가이드(제안값, 고정 요구 아님): 1–5편은 간단 목록, 6–15편은 검색/산업/정렬, 16편 이상은 필요한 복합 필터 및 보기 전환. 데이터 분포와 사용성에 맞게 조정하며 기존 검색 링크를 깨지 않는다.
완료: 복합 필터, 정확한 관련 연구, 페이지 경계·0건·느린 응답·오류·뒤로가기, 미공개/예약/삭제 비노출, 360/390/768/1440px 및 모션 회귀. 소수 연구에서 화면 복잡도 증가 금지.

### v3.2 — Editorial Operations
Studio S2/S3 중심: 검수 체크리스트/검수 상태(초안→검수→승인 준비→발행; 역할 변경 없이 시작), 공개본과 작업본 분리, 변경 전후 비교, 파일 메타데이터/참조/고아 정리(dry-run, 승인 후), private staging 버킷과 공개 배포 정책, 예약·비공개 파일 수명 관리, People/Activities 낙관적 잠금, 운영 이벤트 로그, 미디어와 JSON 백업 및 격리 복원, 관리자 인수인계. H3/H4로 전체 백업·복원과 다른 계정/조직 이전 훈련 및 운영 인수인계 절차를 연결한다.
저장 충돌·파일 공개 위험은 필요시 v3.0으로 앞당긴다. DB 변경은 별도 staging/마이그레이션/rollback 검수 및 승인. 소유자 승인 없는 삭제 금지, revision에서 참조하는 파일도 고려.
완료: 다중 관리자 충돌 시 원본/입력 보존, 잘못된 파일 공개 차단, 실패/재시도/고아 처리 검증, 백업 manifest/체크섬과 실제 미디어 복원 시험, DB 권한 음성 테스트, 감사 기록 및 운영 문서.

### v3.3 — Society Identity
실제 회장 사진·인사말, 운영진 이름/역할/공개 동의, 확정 소개/교육과정, 실제 Activities 기록(계획과 실적 구분), Recruitment 일정·자격·선발·FAQ·공식 빈 PDF/DOCX, 문의 채널. 기존 People/Recruitment 정보 즉시 노출과 디자인 유지. 확정 콘텐츠가 먼저 도착하면 안전 검증 후 앞당길 수 있음.
완료: 실명/사진/일정/연락처 검수 및 공개 동의, 계획/실제 구분, 모바일/키보드 가독성, 모집 상태·파일 없는 경우·공개 다운로드 확인. 개인정보 있는 작성 완료 지원서는 공개 저장소/버킷 금지.

### v3.4 — Public Reach
개별 연구 안정적 slug/URL, canonical, 보고서별 OG/메타데이터, sitemap, 과거 링크 호환. GitHub Pages 정적 생성 또는 대안 비교; 공개 상태와 생성/삭제 동기화, 캐시와 검색엔진 잔존 위험 안내. 비공개가 공개 정적 HTML에서 남는 문제를 먼저 해결. 불필요한 PDF 로딩 제거, 이미지 최적화, 접근성 WCAG 2.2 AA 검토, reduced-motion, 키보드/모달/초점 및 모바일 표.
제안 성능 목표(현장 75백분위 기준, 충분한 샘플 없으면 lab 결과 별도): LCP ≤2.5s, INP ≤200ms, CLS ≤0.1.
완료: 보고서별 공유/직접 접속/메타/sitemap 검증, 비공개 동기화 및 캐시 정책, 기존 hash 링크 호환, 7탭 디자인/모션, 접근성/성능 결과 기록.

## 3.1. 병행 개발 트랙 — Research Importer (RI)

소유자 승인(2026-11-26): 문서 분석 및 게시 초안 자동화 기능을 정식 로드맵에 추가. [Research Importer 상세 명세](RESEARCH_IMPORTER_ROADMAP.md). 외부 AI+JSON 가져오기와 향후 사이트 직접 API 분석을 공통 schema로 연결한다. RI 0.1~0.3은 보고서 도착 전 Studio S0/S1 이후 구현 가능; 실제 문서 분석 품질은 자료 수령 후 검증한다. RI 0.4~1.0은 실제 보고서·비공개 파일 처리·보안·비용 승인 조건을 충족한 뒤 진행한다. AI 직접 발행 금지.
보고서 없이 진행할 작업 패키지 P0~P4 및 검수 기준은 [v3.0 준비 개발 계획](V3.0_PREPARATION_PLAN.md) 참조. 구현과 main 병합은 별도 검수. 문서 승인과 운영 변경 승인 구분.

## 3.2. 병행 개발 트랙 — Ownership & Handover (H0~H4)

2026-12-02 소유자 합의: [이관 및 인수인계 로드맵](OWNERSHIP_AND_HANDOVER_ROADMAP.md). H0 의존성 감사, H1 주소/설정 이식성은 출시 전 후보; H2 운영 책임·도메인·인증은 v3.0 전후; H3 실복원과 H4 이전/승계는 v3.2 중심. 실제 이전은 특정 버전과 무관하게 필요 시 별도 승인 후 실행한다. 먼저 최소 백업/복구 및 권한 점검을 충족해야 하며, H3/H4의 모든 기능 완료까지 출시를 무조건 지연시키지 않는다. v3.4에는 이전 URL 호환·canonical·sitemap 동기화 포함. #56 H0 주요 인벤토리 확보, 세부 검증 잔여; H1~H4 실행 미착수. 조직·계정·DNS·DB 변경 별도 승인. 보고서 분석과 기존 로드맵은 병행 가능.

## 3.3. 병행 개발 트랙 — Performance & Efficiency (PERF0~PERF4)

2026-12-02 소유자 승인: [성능·경량화 로드맵](PERFORMANCE_AND_EFFICIENCY_ROADMAP.md). R8의 기존 성능 기반과 v3.4 목표를 유지하며 실제 측정·저위험 경량화·코드 효율·데이터 규모 대응·지속 관리로 세분화한다. PERF0은 진단만, PERF1은 v3.0 전후 저위험 개선, PERF2는 v3.0~3.2 코드/렌더링 개선, PERF3은 v3.1~3.2 데이터 조회 및 Studio 규모 대응, PERF4는 v3.4 성능 관리. #56 PERF0 핵심 실측 확보/상세 일부 미완료, #60/#62 PERF1 구현 및 실배포 5회 측정 완료(모바일 Cold LCP 6.272→2.544s, TBT 634→685ms; field p75 아님). PERF2/3은 v3.1+ 근거 기반 후속, PERF4 장기; 실제 코드 변경 별도 승인. 현 시점 문서 반영만 승인. GitHub Pages 내 동일 조건 전후 비교만 진행하고, H0~H2 및 RI와 중복 구현 금지. 실제 측정에서 문제 없는 부분은 유지하며 대규모 리팩터링/프레임워크 전환은 별도 결정. 출시 차단 성능 문제만 근거에 따라 앞당긴다.

## 4. 장기 확장 (수요와 데이터 축적 후)

기업별 연구 연혁, 학기별 컬렉션, Annual Research Review, 연구자별 페이지, 원본 기반 재무차트, 후속 연구/가정 비교, 인용 정보 복사, 영문 요약, 기수별 운영 인수인계 발전. 공식 도메인 검토는 H2로 앞당긴다. 우선 기업별 연구 연혁을 검토하되 실제 후속 보고서가 없으면 제작하지 않는다.

## 5. 위험과 공통 품질 게이트

| 위험 | 대응 |
|---|---|
| 비공개 파일/비인가 접근 | P0/P1 후보, v3.0 사전 차단, DB/Storage 직접 권한 테스트 |
| 연구 수치/출처 오류 | 원문 페이지 매핑, 학회 검수 |
| 입력 유실/충돌/파일 고아 | 저장 상태/동시수정/실패 재현, S0/S2 |
| 백업/관리자 교체 | v3.2 H3/H4 실복원·계정 운영 문서 |
| 개인 계정 종속·이전 시 주소/권한 손실 | H0~H4: 의존성 감사, 독립 URL, 최소 백업, 이전 전후 검증 및 별도 승인 |
| 정적 검색 잔존 | v3.4 공개 동기화 및 캐시 정책 |
| 비용/사용량 | 실제 수요에 맞춰 관리, 유료 전환은 별도 승인 |
| UI/모션 회귀 | 기존 디자인 기준 스크린샷, 7탭/모바일/접근성 검사 |
| 성능 회귀·불필요한 경량화 | PERF0~4: 동일 조건 실측/전후 비교, 데이터 규모 검증, 승인된 디자인·기능 유지 |

코드: npm test → 기존 Playwright + 신규 실패 재현 → GitHub Actions → 위험한 저장/권한/파일/복원 변경은 Codex 독립 리뷰 및 수정 후 재검증 → 미해결 P0/P1 없음 → 사용자 검수 → 승인 후 merge → 실제 Pages 확인. mock 테스트와 실제 운영 인증/DB 테스트는 분리. 테스트 결과와 SHA, 실행 링크, NOT RUN/제약을 기록한다.
콘텐츠: 공개 허가 + 학회 내용 검수 + 소유자 발행 승인. 배포 승인과 자료 공개 승인은 서로 대체하지 않는다.

## 6. 근거 자료

- pchjesus. (2026, November 26). *SFC v2.9—운영 기능 전수 검증*. GitHub. https://github.com/pchjesus/sfc-website/blob/main/docs/V2.9_QA_REPORT.md
- pchjesus. (2026). *SFC official website* [Source code]. GitHub. https://github.com/pchjesus/sfc-website/tree/9be1e6caef29ee9490527e3b39782ee859d98f8f
- pchjesus. (2026). *SFC 2.0—Codex verification handoff*. GitHub. https://github.com/pchjesus/sfc-website/blob/main/docs/CODEX_QA.md
- Supabase. (n.d.). *Storage buckets*. https://supabase.com/docs/guides/storage/buckets/fundamentals

## 7. 개발자 계정 및 운영 인수인계 추가 (2026-11-26)

[Developer access, login design and Studio guide](DEVELOPER_ACCESS_AND_STUDIO_GUIDE.md): 제작자 전용 명시적 개발자/소유자 역할(운영 관리자 최대 3명과 분리, 실제 권한 변경 별도 승인), 공개 홈페이지 규격과 로그인 상단 통일 및 비로그인 공개 열람 안내, P4 이후 기능 검증된 Studio 한국어 설명서와 개발자 유지보수 부록. 기존 권한 정책을 우회하지 않으며 역할 도입은 staging 및 실제 권한 검증 후 진행한다.

## 8. 보고서 수령 전 통합 선행 개발 (2026-11-27)

[상세 R0–R8 명세](V3_READINESS_PLAN.md): R0 기준선, R1 편집·Reader, R2 검수·파일, R3 Importer, R4 운영·Developer, R5 도움말·E2E, R6 Library(검색/링크/관련 연구 로직), R7 Society Identity(편집/공개/상태 검증), R8 Public Reach(SEO 후보/접근성/성능/RC). v3.1~v3.4에서 데이터 독립적 기능만 앞당긴다. 실제 분류·차트·공식 인물/일정·보고서별 검색 노출 및 모든 운영 권한/DB 변경은 별도 게이트. R0–R8 및 Preflight main 병합/배포 완료; 실제 출시 전 [정비 계획](V3_RELEASE_PREPARATION.md)의 운영·자료·보안 게이트와 H0~H4 계획은 별도 관리. 계정 생성 및 H/PERF 트랙 착수는 보류. 보고서 수령 또는 개발자 자문 후 재평가.

## 9. 실자료 수령 후 Research Publishing Harness RH-A~RH-F (2026-12-03)

첫 GS건설 연구보고서를 실제 검수 자료로 수령함. **고정 보고서 포맷이 아닌, 연구 유형에 적응하는 범용 하네스**를 목표로 [RH-A~RH-F 실행 지시서](RESEARCH_HARNESS_EXECUTION_ROADMAP.md)를 승인함. RH-A는 draft [PR #27](https://github.com/pchjesus/sfc-website/pull/27)의 안정화, RH-B는 유형별 AI/JSON·근거 변환, RH-C는 Studio 수치/표/차트 편집 UX, RH-D는 공개 Reader·Research·Home, RH-E는 실자료와 다종 합성 테스트, RH-F는 최초 발행 전 통합·실환경 보안 검수이다. 기존 RI·Studio 기능과 데이터베이스를 재사용하고 R0~R8을 중복 개발하지 않음.

**이번 main 반영은 문서만**, 기존 화면·데이터·배포 실행 코드는 그대로. PR #27 코드는 미병합. 하네스 개발은 별도 브랜치에서 RH-A부터 착수하되 main 병합/운영 변경/실제 연구자료 공개/운영 Auth/RLS/Storage/유료 API는 별도 승인 필요. H0~H4, PERF0~PERF4도 자동 착수하지 않음. 2026-12-09 개발자 자문 후 필요 시 변경 우선순위를 재검토.

## 9. 실자료 기반 범용 Research Publishing Harness (2026-12-03)

첫 실제 연구자료를 수령하여 [RH-A~RH-F 고도화 실행 명세](RESEARCH_HARNESS_V3_PLAN.md)를 기존 로드맵에 편입한다. GS건설 보고서는 고정 형식이 아니라 최초 검증 사례다. 기존 RI 0.1, Studio와 Reader를 유지하되 다양한 연구 유형의 구조화 표시·근거 검수·작성 편의·모바일·PDF 선택 열람을 완성한다.

실행 우선순위: **RH-A PR #27 안전성·회귀 검증 → RH-B 범용 변환 → RH-C Studio UX → RH-D Reader/Research/Home → RH-E 실제·합성 문서 검수 → RH-F 별도 발행 게이트**. PR #27은 draft이며 아직 main에 코드 병합하지 않는다. 공개 GitHub에는 승인 전 실제 보고서와 변환 원고를 올리지 않는다. H0~H4/PERF0~4 미착수, 실제 Auth/RLS/Storage·계정·DB·파일·도메인 변경은 별도 승인 필요. 12/9 기술 자문과 조정 가능.

## 10. Research Harness 코드 병합 완료 및 다음 실행순서 (2026-12-03)

**상태 갱신:** 위 9항의 'PR #27 draft/미병합' 및 기존 main SHA는 해당 시점의 개발 이력이다. 이후 소유자 명시적 승인 하에 RH-A~F PR [#27](https://github.com/pchjesus/sfc-website/pull/27), [#30](https://github.com/pchjesus/sfc-website/pull/30), [#31](https://github.com/pchjesus/sfc-website/pull/31), [#32](https://github.com/pchjesus/sfc-website/pull/32), Reader/preview 정리 [#33](https://github.com/pchjesus/sfc-website/pull/33)을 차례대로 main에 병합했다. 최종 코드 SHA `3ca885b7f65140683bc5db255745beaec1376863`. QA 결과는 [최종 통합 CI](https://github.com/pchjesus/sfc-website/actions/runs/46933777695)와 [Pages 배포](https://github.com/pchjesus/sfc-website/actions/runs/46933774999)에서 SHA 기준 확인한다. 실제 연구 원문·운영 권한/Storage 발행 게이트는 **여전히 미완료**다.

**즉시 후속 작업(출시 전 개선):** 사용자 Studio 실사용 검수에서 확인된 표·그래프 편집 불편은 [#35](https://github.com/pchjesus/sfc-website/issues/35)로 기록한다. 이는 RH-C의 잔여 UX를 기존 **v3.2 Editorial Operations**의 작성 편의 개선과 연결하여 필요한 만큼 앞당기는 작업이다. 기존 에디터·자동저장·복구·충돌 방지·Reader 렌더링을 유지하고 사용자 검수 뒤 별도 PR로 개발한다. 새로운 데이터베이스나 편집 프레임워크는 기본 도입하지 않는다.

**그다음 v3.0 First Publication:** 최초 실제 보고서 원문 수치·인용·방법·한계·작성일·저자·공개 허가 검증 → 승인받은 환경에서 Auth/JWT/RLS/Storage·파일 공개 수명·실제 계정 검증 → 비로그인 Reader/원본 PDF 확인 → **별도 콘텐츠 발행 승인**. 코드를 배포했다고 실제 보고서가 발행된 것은 아니다.

**병행 진단:** H0(소유권·주소·Supabase·배포 의존성 감사)과 PERF0(실제 운영 사이트 성능 baseline)를 자문 후 독립 승인 하에 착수. 측정 없이 프레임워크 전환·도메인·호스팅·DB 변경을 실행하지 않는다. 이후 보고서 누적에 맞춰 v3.1 Library, v3.2 운영 복원·권한, 실제 소개 자료 확보 시 v3.3 Society Identity, v3.4 SEO·접근성·성능을 선별적으로 시행한다.

## 11. NAV 공개 홈페이지 탐색 개선 (2026-12-04 승인)

학회장 첫 방문 피드백을 반영하여 [NAV-0~NAV-4 상세 명세](NAV_DISCOVERY_ROADMAP.md)를 **v3.0 First Publication 이전의 공개 탐색 UX 단계**로 추가한다. 한국어 중심 메뉴(모바일 영어 보조), Home의 핵심 4개 바로가기, 모바일 Hero 비율 및 메뉴 조작 개선, 7탭·4폭·키보드·reduced-motion 회귀를 포함한다. 승인된 금융 연구기관 디자인/사진/모션과 기존 연구 공개 게이트는 유지한다.

진행 순서: **NAV 탐색 UX → RH-C Studio B+ UX(Issue #35) → 실제 GS건설 보고서 검수 → 실제 Auth/JWT/RLS/Storage 보안 게이트 → 별도 콘텐츠 공개 승인**. Studio B+는 Google Docs/Sheets 등의 익숙한 조작 방식을 선택적으로 참고하되 별도 트랙이며 데이터 형식·권한·저장을 보존한다. H0~H4/PERF0~4는 여전히 별도 승인 전 미착수; 개발자 자문(2026-12-09)에 따른 독립 검토 대상. NAV 기능 코드의 QA·main/Pages 증거는 [현재 기준선](CURRENT_BASELINE.md)에 별도 기록한다.


## 12. NAV-5~NAV-8 — 탭 모션 절제·홈 정보 중복 제거 (2026-12-04)

학회장 2차 피드백: 홈 Hero는 유지, 탭 이동 때 반복되는 시네마틱 전환과 내부 카드/문구의 스크롤 등장 애니메이션은 피로를 유발. NAV 바로가기 하단의 Why SFC·15주 과정·모집 안내는 타 탭과 역할이 중복. [NAV 상세 계획](NAV_DISCOVERY_ROADMAP.md)에 NAV-5 탭 재방문 모션 축소, NAV-6 정보 영역 수동 애니메이션 정리, NAV-7 홈 하단을 단일 연구 미리보기·실제 공개 소식 중심으로 간소화, NAV-8 전체 회귀 및 모바일 검증을 추가한다. Home Hero/브랜드 연출 및 상호작용 상태 피드백은 유지한다.

실행 방식: **로드맵 문서 main 반영 → 별도 패치 PR QA → 승인된 코드 main/Pages 배포**. 이후 RH-C Studio B+ (Issue #35) → 원본 PDF 검수 → 별도 출시 보안·콘텐츠 승인 순서를 유지한다. H0~H4/PERF0~PERF4와 실운영 DB·계정 변경은 승인하지 않는다.


## 13. NAV-5~NAV-8 구현·배포 완료 (2026-12-04)

[PR #38](https://github.com/pchjesus/sfc-website/pull/38)에서 계획 main 병합, [PR #39](https://github.com/pchjesus/sfc-website/pull/39)에서 모션 예산 및 Home 하단 정보 구조 패치를 main `cf46bb67114663222e63e40616f9468412784250`에 병합. [후보 QA](https://github.com/pchjesus/sfc-website/actions/runs/47292985718), [시각 모션 QA](https://github.com/pchjesus/sfc-website/actions/runs/47292985770), [병합 후 QA](https://github.com/pchjesus/sfc-website/actions/runs/47293585800), [Pages 배포](https://github.com/pchjesus/sfc-website/actions/runs/47293584073) SUCCESS.

홈 Hero/핵심 4개 링크와 Reader·CMS·Studio·7개 탭 보존; 반복 화면/목록/스크롤 진입 효과 축소, Home 중복 소개·활동·모집 섹션 제거, 대표 연구 1건 + 공개 소식 최대 2건. **실제 기기 체감과 운영 보안은 별도 미검증**. 다음 개발은 RH-C Studio B+ [#35](https://github.com/pchjesus/sfc-website/issues/35); 코드 배포와 연구 공식 발행을 혼동하지 않는다.


## 14. NAV-9 — Subtle First Entrance (2026-12-04, 검수 후보)

[NAV 로드맵](NAV_DISCOVERY_ROADMAP.md)에 **내부 6개 탭 첫 진입 시 상단 제목·첫 콘텐츠 동시 400ms 페이드/7px 상승**을 추가. Home Hero와 검색·아코디언·About 도식의 기능성 애니메이션은 보존하고, 재방문·스크롤의 반복 수동 연출은 복구하지 않는다. 별도 PR에서 테스트·사용자 조작 미리보기 제공 후 승인 시 병합; 실제 발행 및 Studio B+ Issue #35와 독립된 소규모 패치다.


## 15. NAV-9 Fade 조정 — 사용자 추가 피드백

처음의 약한 90%→100% 페이드와 7px 상승 대신, 내부 탭 최초 방문의 상단 제목 및 첫 콘텐츠가 **완전 투명→선명** 상태로 **580ms 동시 페이드인**하도록 조정. 재방문, 스크롤, Home Hero 및 CMS/Studio/Reader·권한 동작은 변경하지 않는다. NAV 정식 출시 다음 RH-C Studio B+ (#35) 순서 유지. 상세 수용 기준은 [NAV 로드맵](NAV_DISCOVERY_ROADMAP.md).


## 16. NAV-10 — 반복 진입에도 잔잔한 페이드 표시 (2026-12-18)

NAV-9의 580ms 순수 페이드가 사용자 검수에서 호평을 받음. 후속 요청으로 6개 내부 공개 탭을 다시 방문할 때도 동일한 상단 페이드 효과를 적용. Home의 첫 진입 시네마틱은 최초 1회만, 재방문은 텍스트 레이어의 580ms 페이드만 실행한다. 과거 스크롤 트리거/이동/시차 효과는 되살리지 않고 reduced-motion을 유지한다. 자세한 범위 및 복구 기준은 [NAV 로드맵](NAV_DISCOVERY_ROADMAP.md). Studio B+ 및 실제 발행의 승인 게이트는 변경하지 않는다.


## 17. RH-C Studio B++ 표시 선택 및 실제 보고서 전환 (2026-12-19)

운영자 검수 결과 분할 미리보기가 유용하고 JSON 임시글 자동 생성이 작동함을 확인. Studio B+ 통합 PR #45 후속으로 표의 **상단 행 강조 / 좌측 열 강조**, 비교 막대그래프의 **가로 / 세로 방향**을 선택 가능하게 확장한다. 기본값은 기존 연구보고서와 동일하며, 새 표시 옵션만 공용 Research Harness 파서·Reader·Studio 미리보기·기존 요소 재편집에 선택적으로 기록한다. JSON RI 0.1 스키마, 표·숫자 본문 및 출처는 변경하지 않는다.

이후 실제 문서 1건을 비공개로 외부 AI→JSON→신규 임시글→Reader 검수에 통과시키고 연구 유형이 다른 1건으로 범용성을 확인한다. [실자료 검수 및 RI 0.4 선행 조건](RESEARCH_PIPELINE_NEXT_STEPS.md). 실자료·작성자/원문 권리·근거·원문 수치 검증이 완료되기 전 공식 게시를 하지 않는다. 직접 PDF API 분석(RI 0.4), 운영 DB/권한/스토리지/유료 서비스, 도메인·People PR #46은 이번 코드 승인과 별개다.


## 18. People 프로필 사진 복사 억제·약력 UX — 2026-12-19

Antigravity PR #46의 시안과 코드를 최신 Studio B++ main 이후 별도 릴리스 PR로 통합. People 공개 프로필은 사진이 없을 때 텍스트·약력 목록, 존재할 때만 이미지 일반 복사 억제 레이어를 표시한다. HTTPS의 SFC 소유 공개 사진 경로만 허용하며, 컬럼 `photo_url` 없는 운영 DB에서는 기존 조회로 안전하게 되돌아간다. 정식 사진 등록/초상권 동의/Storage RLS/DB SQL/Studio 사진 편집은 **미착수·별도 승인**. 복사 억제는 DRM이나 실제 사진 유출 방지 수단이 아님. 상세 동작·한계·검증은 [People photo release](PEOPLE_PHOTO_PROTECTION_RELEASE.md) 참조. Studio B++·NAV-10 코드는 그대로 보존한다.

## 19. 2026-12-19 — 운영 아키텍처 확정 및 출시 게이트 최신화

- **고정 호스팅:** GitHub Pages 현재 사이트 유지. Supabase를 PostgreSQL DB·Auth·Storage 백엔드로 지속 사용. 공개용 PDF·운영진 사진은 Supabase Storage, 출처/저자/보고서·인물 메타데이터는 PostgreSQL 관리. 저장 위치·공개 경로/권한·삭제/철회는 별도 실환경 검증 및 승인.
- **이미 완료:** RH-C Studio B++ #45 및 People 보호 #47 **main 병합/QA/Pages 완료**. 원형 PR #44(중복 후보), #46(후속 #47로 대체)과 Issue #35는 역사 참조/종결 대상으로 관리. 오래된 문구의 'RH-C B+ 미착수'·'PR #46 미병합'은 당시 상태임.
- **계속 남은 v3.0:** 첫 PDF 실제 내용 검수 및 JSON 임시글, 이미지/수치 원문·권리 확인; 실제 Auth/RLS/Storage·파일 수명·관리자 회수 및 최소 복원 시험; 학회 콘텐츠 공개 승인. [L0–L6 최신 표](V3_RELEASE_PREPARATION.md).
- **병행:** H0 의존성 감사 및 PERF0 **현재 GitHub Pages 환경** 실측. H1은 Pages 경로/자체 도메인 호환성, H2는 운영 책임·선택 도메인·복구. Cloudflare/호스팅 이전 후보는 추진하지 않음.
- **후속:** v3.1 실데이터 축적 후 검색, v3.2 검수/버전·미디어 백업·인수인계, v3.3 실제 사진·인물·활동 게시, v3.4 개별 URL/SEO/WCAG/성능. 상세 계획과 새 채팅 연결은 [2026-12-19 기준선](RELEASE_BASELINE_2026-12-19.md).
