# SFC v3.0 출시 기준선 — 2026-12-19

**2026-12-21 v3.0.1 운영 기준:** 이 파일은 12월 19일 출시 전 기준선의 역사 기록이다. v3.0 첫 연구 발행과 #67/#68 패치 완료, L2/L3 일부 미완료. 현재 게이트 표는 V3_RELEASE_PREPARATION.md 참조. [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) · [최신 기준](CURRENT_BASELINE.md). 기능 기준 main `7dcf56d` CI/Pages SUCCESS. 아래 이전 날짜의 상태·계획·검증 증거는 당시 이력이며 현황은 이 항목이 우선한다.

**2026-12-19 Boyacto 실자료 추가 발견사항 — 최신 실행 기준:** [Research Harness 출시 전 보완 RP-4H1~H6](RESEARCH_HARNESS_HARDENING_ROADMAP_2026-12-19.md). 이전 #56 자동 검수 보고는 유효한 역사적 증거이나 RP-4 최종 수용을 보류한다. 기존 #54 기준선/세로 막대/muted 및 #55 편집 안전성은 유지·재검증, 신규 결함은 재현 후 최소 수정. 숫자·표·파서 안전, 저자/권리와 검토 근거 보존/발행 게이트를 출시 전 필수로 추가하고 문서 표현·목차·그래프 확장은 선별 시행. 비공개 검수 자료는 저장소/Pages/Actions에 올리지 않는다. RP-5A/C 보안 게이트와 PERF1 우선순위는 유지·병행 가능; 실제 구현 및 운영 변경·공식 발행은 별도 승인. 이 문서 반영은 개발 착수/통과가 아니다.

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 후속 기준 — 보안 자문·실자료 진행 최신화:** [RP-5 운영 보안·도메인 실행 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) 우선 적용. main `bb4a7ae` CI/Pages SUCCESS, Draft [#51](https://github.com/pchjesus/sfc-website/pull/51) `ee0a0cc` CI/preview SUCCESS, RP-1/2 자동 검수 보고 완료·최종 수용 대기(비공개 JSON/화면·원문 대조·저장 복구 확인 필요). 운영 DB 읽기 전용 예비 확인: CMS RLS 6/6, Auth/관리자/게시물/미디어 0, sfc-media public, photo_url 없음, 보안 advisor warning 이상 0. main 보호/Rulesets 없음. 자문상 공개 가입 활성은 독립 미확인. RP-5A(가입·MFA·초대/allowlist·main 보호·파일 정책), RP-5B(H0/PERF0), RP-5C(실 JWT/RLS/Storage/복구·독립 보안), 선택적 H1/H2-D(도메인)를 구분. 운영 설정 및 도메인 변경, 실제 발행·PR #51 병합은 이 문서 승인 범위 밖.

**2026-12-19 후속 승인 — 원본 참고자료 예외:** 사용자 공개 저장소 등록 승인에 따라 첫 번째 16페이지 최종 결과보고서 1부만 [GitHub 참고 원본 PDF](https://github.com/pchjesus/sfc-website/blob/a21cde97798466f6988f26ae63b88aa9eac0c01e/reference/research/study-sangsaeng-plus-final-report.pdf)에 보관한다. 브랜치 `reference/pre-foundation-report`, 경로 `reference/research/study-sangsaeng-plus-final-report.pdf`, 원본 Git blob `2a5014353093058eb1bc590e5430e3ef5769b1c2`, SHA-256 `62fd387ef8cb1f86005f5653ead51174dbb011204a083650d57615edc64e5388` (833,853 bytes). 이 파일은 공개 저장소에서 접근 가능하나 Pages 배포 브랜치 main에는 넣지 않는다. 기존 비공개 원본 금지 규칙의 **이 파일 한정 예외**이며, 다른 제출본·검수 JSON·개인정보·미승인 자료는 여전히 공개 금지. 공식 홈페이지 Research 발행, Supabase 등록, L0~L6 및 공동저자/프로그램 권리 확인은 별개이며 RP 구현 착수도 미승인. 다음 작업자는 위 고정 링크에서 원본을 얻어 해시를 확인할 수 있다.

**2026-12-19 후속 결정:** 실제 동일 연구의 두 PDF 판본을 비공개로 수령했다. 첫 콘텐츠는 SFC 창립 전 스터디상생플러스 선행 연구 사례이며 SFC 자체 연구 실적과 구별한다. [RP-1~RP-6 실행 명세](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md)가 향후 변환·검수·공개 순서의 정본이다. v3.0은 L0~L6를 충족한 선행 연구 공개 및 홈페이지 정식 출시로 정의한다. 실제 자체 연구는 학회 활동 이후 별도 발행한다. 이 문서는 계획 승인만 의미하며 RP-1~RP-6 착수·운영 변경·공개 권리/발행 승인은 아직 아니다.

> **이 문서와 [v3.x 로드맵](V3_ROADMAP.md)의 최신화 섹션이 현행 기준**이다. 날짜가 이전인 PR/커밋 상태, 예전의 '미착수' 표현 및 외부 호스팅 비교는 당시 의사결정 이력이며 최신 운영 상태를 대체하지 않는다.

## 1. 확정 운영 아키텍처 (사용자 결정, 2026-12-19)

| 역할 | 확정 서비스 | 운영 원칙 |
|---|---|---|
| 공개 사이트·Studio 프런트엔드, 버전관리·CI/CD | **GitHub 저장소 + GitHub Pages** | 현 주소와 GitHub Pages를 유지. Cloudflare/별도 호스팅 이전·비교·파일 배포 이전은 **활성 로드맵에서 제외**. |
| 게시글/연구/인물/모집 메타데이터 | **Supabase PostgreSQL** | 기존 CMS 테이블과 RLS 사용; 승인된 migration만 시행. URL은 데이터 참조이지 파일 보안의 증명이 아님. |
| 관리자·개발자 인증 및 세션 | **Supabase Auth** | 실제 JWT·RLS·세션 만료/회수는 아직 별도 실환경 검증 필요. 관리자 최대 3명 정책 및 계정별 권한 유지. |
| PDF 원본·공개 인물 사진·승인된 첨부파일 | **Supabase Storage** | 최종 공개 승인 파일만 공개 경로에 보관. 비공개 초안/미공개 보고서/개인 지원서는 공개 버킷에 넣지 않는다. |
| 파일과 게시물 연결 | **PostgreSQL의 검증된 참조** | 게시물 상태를 비공개로 바꾸어도 이미 공개된 Storage URL이 자동 회수되지 않는다. 파일 비공개/삭제/교체 정책은 별도 설계. |

- **Supabase가 백엔드**다. 표/작성자/보고서 메타데이터는 PostgreSQL, 바이너리 PDF/이미지는 Storage에 저장한다. GitHub는 애플리케이션 소스·정적 UI/허가된 디자인 에셋이며 **실제 원본 PDF·회원 초상·비공개 데이터의 저장처가 아니다.**
- 운영진 사진 기능은 [PR #47](https://github.com/pchjesus/sfc-website/pull/47)에서 **표시·보조 복사 억제 UI만 배포 완료**. 실제 `photo_url` migration, Supabase Storage 업로드/수정 UI, 사진 게시 및 삭제·동의 철회는 **미구현·미승인**. 보호 오버레이는 원본 URL/스크린샷/개발자 도구 접근을 막지 못한다.
- 연구보고서 PDF를 Studio에 첨부할 수 있는 코드가 있어도, **정식 공개 전 원문/권리/Storage 직접 URL 검수**를 생략하지 않는다. 외부 AI는 현재 PDF를 **사이트 내부에서 직접 분석하지 않음**: 승인된 원문 → 외부 AI 프롬프트 → RI 0.1 JSON → Studio 임시글의 독립 단계다.
- 도메인 후보 `www.sfc-research.co.kr`은 **미구매·미연결·등록 가능 여부 미확인**. 선택 시 GitHub Pages 사용자 지정 도메인·HTTPS·Supabase Auth redirect·기존 URL 공유·canonical/sitemap 순서로 시험. **자체 도메인은 첫 공개를 무조건 막는 요구사항이 아님**.
- H0/H1의 경로 점검은 Pages 현재 URL와 잠재적 자체 도메인의 이식성만 점검한다. **Cloudflare 비용/성능 비교·Cloudflare Pages 전환·별도 가입**을 다음 액션으로 제안하지 않는다(사용자가 나중에 재결정한 경우만 별도 계획).
- 이 결정은 **문서 및 구현 범위 확정**이지 DB·Storage·Auth·DNS 설정을 수행하거나 데이터를 옮긴 승인과는 다르다.

## 2. 2026-12-19 실제 운영 코드 / 이전 이력과 구별

- `main` 확인 기준(이 문서 작업 전): **`f86b2ac3f913b7cccb95a7cac0e31d674bd5f94c`**, [병합 후 전체 QA](https://github.com/pchjesus/sfc-website/actions/runs/50438400077) SUCCESS 및 [GitHub Pages 빌드/배포](https://github.com/pchjesus/sfc-website/actions/runs/50438398969) SUCCESS, 동일 SHA. **문서만 변경하는 이번 PR의 새 SHA는 별도 확인**.
- R0–R8 / Preflight 기반, Research Harness RH-A–RH-F 코드, NAV-0–NAV-10(내부 탭 580ms 매 재진입 페이드), [Studio B++ PR #45](https://github.com/pchjesus/sfc-website/pull/45) (표/그래프 방향, 분할 Reader, JSON 가져오기, 편집 보호), [People PR #47](https://github.com/pchjesus/sfc-website/pull/47)(약력/이미지 표시 보조 억제)까지 `main` 구현·모의 QA·Pages 배포 완료.
- 해당 기능은 **v3.0 첫 공식 보고서 게시를 의미하지 않는다**. 실제 관리자 Auth/JWT/RLS/Storage CRUD, 비공개 파일 직접 접근, 저자·공개 허가, 원본 보고서 내용 대조, 실기기 사용성, 독립 보안 검토 및 첫 공식 콘텐츠 공개는 완료 증거가 없다.
- 동일 선행 연구의 두 PDF 판본을 비공개로 수령하고 예비 구조 검토를 완료했다. 원문 재게시 권리, 정확한 변환·대조, 실제 Studio 검수 및 정식 발행 승인은 미완료. 다음 작업자는 원본을 비공개로 별도 제공받아야 할 수 있다.
- 원형 [PR #44](https://github.com/pchjesus/sfc-website/pull/44)와 [Issue #35](https://github.com/pchjesus/sfc-website/issues/35)는 Studio B++로 통합되어 **중복 후속 정리 대상**. 원형 [PR #46](https://github.com/pchjesus/sfc-website/pull/46)은 #47로 대체·미병합 종료. 이력 변경은 배포 동작을 바꾸지 않는다.

## 3. 선행 연구 공개 및 정식 홈페이지 출시 차단 기준 (v3.0 / L0–L6)

| 게이트 | 반드시 해야 하는 일 | 현재 판단 |
|---|---|---|
| **L0 코드·독립 리뷰** | 현재 main 단위·브라우저·모바일/키보드 회귀 + 실운영 파일/권한 변경에 대한 독립 보안 점검; 미해결 P0/P1 없음 | 자동검증 PASS, 독립 보안검토 **NOT RUN/미확인** |
| **L1 배포·접속** | Pages main SHA/배포 일치, 실제 root/7탭/Studio·Reader·첨부 URL·캐시/브라우저 404 확인 | 빌드/배포 성공, 실기기·실제 HTTP 동작 종합검수 잔여 |
| **L2 운영 결정(H0/H2)** | 현재 GitHub Pages+Supabase 책임자, 최초 관리자·복구 담당·계정/MFA/회수, 비공개 PDF 정책·최소 백업, 최종 주소(현 Pages 또는 구매 확정 도메인) | 아키텍처는 확정, 책임·계정·복구·주소 검증은 **미완료** |
| **L3 실제 권한·파일 보안** | 승인된 환경에서 익명/비관리/관리 JWT와 Postgres RLS SELECT/CRUD, Supabase Storage 공개/비공개 URL, 인증 리디렉션, 수정·예약·삭제·접근 회수 테스트 | **#56 공개 가입 FAIL / 실제 JWT·CRUD NOT RUN**. 모의 CI 성공으로 대체 불가 |
| **L4 자료·공개권리** | 실제 PDF 최종본, 저자/팀·작성일·기준일, 재배포 및 2차 웹게시 동의, 비공개 정보, 파일 및 사진 관련 권리 확인 | **미완료** |
| **L5 변환·원문 검수** | 외부 AI JSON→Studio 신규 임시글, 원문의 페이지별 숫자·단위·기간·표·방법·결론·인용/한계 대조, Reader/PDF/모바일·복구 확인 | Synthetic 및 #56 자동 검수 보고 통과(7/7·4/4), **RP-4H 추가 검수 및 최종 수용 대기** |
| **L6 별도 공개 승인** | 학회 책임자와 소유자의 콘텐츠 발행 승인, 최종 PDF만 공개 Storage 등록, 실제 읽기/공유/비공개 취소 확인, DEMO 정리 | **NOT RUN** |

**출시 수용 규칙:** L0~L6의 차단 항목을 문서화한 증거로 검증한 후 첫 보고서 발행. 일부 사소한 개선은 정식 출시 후 지속 업데이트 가능하지만, 미확인 실제 권한·파일 공개·원문 오류를 PASS로 처리해서는 안 된다.

## 4. 출시 전 최소 작업 순서 (다음 채팅 시작점)

1. **R-Baseline 문서/중복 이슈 정리** — 이번 PR에서 문서만 최신화, 자동 QA·Pages 확인, #35/#44 중복 정리. 운영 DB/계정/호스팅 변경 없음.
2. **RP-1~RP-4 / RH-E + RI I-08** — 승인된 비공개 환경에서 동일 선행 연구의 원본→RI JSON→격리 Studio 신규 임시글→Reader 검수. 원문 충실도와 범용 표현 격차를 확인하고 필요한 코드만 별도 승인 후 개선. 다른 실제 유형은 첫 사례 이후 선택 검증.
3. **H0 최소 소유권·환경 의존 감사 + PERF0 읽기 전용 실제 GitHub Pages 성능 측정** — 보고서 검수와 병렬 가능. Pages/Supabase 운영 고정; 재호스팅 불필요. 성능 수치가 실제로 나쁠 때만 PERF1 개선.
4. **H2 최소 운영 정책 + L3 실환경 보안 게이트** — 승인된 관리자 개별 계정, RLS/Storage JWT 및 세션·복구, 비공개 미디어 수명·백업 최소 절차. 새 SQL/Storage/도메인 설정은 변경 내용별 별도 승인.
5. **RP-6 / v3.0 Official Website Launch** — 선행 연구 콘텐츠 별도 승인 후 PDF/Reader 익명 접근, 링크·모바일·비공개 상태 및 DEMO 정리. SFC 자체 연구는 학회 활동 시작 이후 별도 발행; 출시 뒤 v3.1~v3.4 증분 개발.

## 5. 정식 출시 후 증분 로드맵

- **v3.1 Research Library:** 실제 연구 자료가 쌓이면 기업/산업/연도/저자 필터·관련 연구·검색 정확성. 초기 1–5편은 간결한 목록 유지.
- **v3.2 Editorial Operations:** 공개본/작업본 분리, 동시 편집 CAS(특히 People/Activities), 검수 상태, 원본/첨부 참조·고아 파일, Supabase private staging/공개 전환, 미디어+데이터 백업/격리 복원과 H3/H4 후임 인수인계.
- **v3.3 Society Identity:** 승인된 운영진 실명·사진·약력과 게시 동의, 확정 커리큘럼/활동/모집 일정, 사진 업로드·삭제·철회 UX. GitHub에 개인 사진 원본을 저장하지 않음.
- **v3.4 Public Reach:** 보고서 개별 공개 URL/slug, OG·canonical·sitemap과 현재/옛 Pages 링크 호환, 비공개/삭제 시 검색 캐시 안내, WCAG 2.2 AA·성능 검증.
- **RI 0.4:** 실제 PDF→외부 AI→JSON 검수 성능을 확인한 뒤 비용·개인정보·API 키·Supabase Edge Functions 권한/삭제 정책 별도 승인으로 검토. **기본 출시 차단 요소가 아님**.
- **H3/H4 전체 이전 및 PERF1–4:** 이용량·위험·측정 근거를 기준으로 단계별 수행. GitHub Pages 유지와 충돌하지 않아야 한다.

## 6. 문서/이력 규율
- 날짜별 이전 SHA/계획은 역사 기록으로 보존하되 **맨 위 최신 기준선이 우선**. 새 채팅에서는 먼저 main HEAD와 최근 GitHub Actions를 다시 조회한다.
- 코드는 별도 branch→PR→정적/브라우저/시각 QA→사용자 승인→main→Pages SHA 확인. 실데이터/계정/DNS/Storage 변경·공식 게시에는 별도 명시적 승인.
- 공개 PR/README/테스트 로그에는 실사 보고서 원본, 초상권 자료, 개인정보, 비밀키·토큰을 올리지 않는다. JSON의 형식 PASS는 실제 수치/저작권 검증과 다르다.

## 참고
- pchjesus. (2026). *SFC v3.x — 개발 로드맵* [저장소 문서]. [V3_ROADMAP.md](V3_ROADMAP.md).
- pchjesus. (2026). *SFC v3.0 출시 전 정비 / 승인 게이트* [저장소 문서]. [V3_RELEASE_PREPARATION.md](V3_RELEASE_PREPARATION.md).
- Supabase. (n.d.). *Storage buckets*. https://supabase.com/docs/guides/storage/buckets/fundamentals
- GitHub. (n.d.). *Configuring a custom domain for your GitHub Pages site*. https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site
