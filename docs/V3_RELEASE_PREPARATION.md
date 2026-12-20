# SFC v3.0 — 출시 전 해결 과제 및 승인 게이트 (2026-12-19)

**2026-12-21 운영 기준 — v3.0 공식 출시 및 v3.0.1 통합 완료:** [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) 우선. 기능 기준 main `7dcf56df48ca3857fbf4100cb65402bdb59c348e`, #66/#67/#68 MERGED, #68 최종 후보 CI/Preview SUCCESS, [Pages #50655123530](https://github.com/pchjesus/sfc-website/actions/runs/50655123530) SUCCESS; [병합 후 CI #50655125058](https://github.com/pchjesus/sfc-website/actions/runs/50655125058) SUCCESS. Reader 타이포그래피/부제 분리, 기본 임시 세션의 홈페이지 이동 로그아웃(로그인 유지 선택 시 유지), 공개 7탭/Reader 스크롤 진행선, Studio 계정 관리 용량 안내 적용. 첫 선행 연구 1건 및 PDF 발행 완료. RP-4/L4~L6 수용·발행은 출시 기록 기준; RP-5A/C는 일부 완료, MFA·비관리자 JWT·권한 회수·격리 복원 잔여. 용량 계기판은 설계만 완료, 별도 승인 후 v3.0.2 후보. PERF1 실배포 측정 완료, PERF2/3 v3.1+ 이관. 실제 운영진/교육/모집 등록·사진 컬럼·도메인 선택 별도 승인. 아래 출시 전 기록·SHA·미착수/차단 표기는 당시 이력이며 현황은 본 기준과 live HEAD 우선.

**2026-12-20 v3.0 공식 출시 완료 (`main` `c45e3de`):** [v3.0 공식 출시 기록](V3_LAUNCH_RECORD_2026-12-20.md) 참조. 첫 창립 전 선행 연구(`#post-3bbac3c1-a7b6-4436-ab49-9058dc47deb5`, PDF `833,853 bytes`) 공식 발행 및 익명 PC·모바일 현장 검증 6/6, `npm run guard:public` `EXIT 0`, GitHub `main` 보호(`qa`/`browser`) 완료. 후속 과제: GitHub·Supabase MFA 활성화, 비관리자 JWT/회수 보완, 운영진/활동/모집 실데이터 등록, v3.0.1 Reader 타이포그래피 다듬기 및 v3.1~v3.4 로드맵.

**2026-12-20 v3.0 출시 전 기준선 최신화:** `main` `dca7f5c` ([CI #50586786174](https://github.com/pchjesus/sfc-website/actions/runs/50586786174) 17종 Playwright SUCCESS, [Pages #50586784773](https://github.com/pchjesus/sfc-website/actions/runs/50586784773) SUCCESS). PR #58(RP-4H2)·#59(RP-4H3)·#60(PERF1)·#61(RP-4H4 선별) **코드 구현·합성 테스트·배포 완료**. 실배포 Pages 5회 공식 재측정 완료(모바일 Cold LCP `6,272ms` → `2,544ms` -59.4%, PERF2/3 v3.1+ 이관). 비공개 `dca7f5c` 격리 RP-4H5 7/7 PASS 보고(16p 물리=표지+15p 본문 확인, 권리·`sealReview`·번들·stale 차단·200% 확대), **L5 사용자 최종 수용 PENDING**. C4: `photo_url` 장애 시 일괄 `NULL`/`DROP COLUMN` 금지(백업 후 영향 행/객체만 선별 복구); v3.0 텍스트 약력 출시 시 `photo_url` 미적용 유지 가능(v3.3 이관). C5: v3.0은 최대 3명 신뢰 superadmin + 로컬 SHA-256 검수 번들(`private-review.json`) 보호 보관 + 소유자 명시 승인 절차로 운용하고(직접 API 우회·다중 관리자 중앙 이력 부재 등 한계 명시), 서버 측 검수 강제는 v3.2 이관. 출시 차단 잔여: **RP-5A**(공개 가입 `FAIL` 차단 P0, 최초 관리자 SQL bootstrap·MFA, `main` 보호 `qa`/`browser` P1), **L3/RP-5C**(실 3역할 JWT/RLS/Storage/복구 `NOT RUN`), **L4**(공동저자·프로그램 권리) 및 **L6**(소유자 공식 발행 승인 `NOT RUN`).

**2026-12-19 Boyacto 실자료 추가 발견사항 — 최신 실행 기준:** [Research Harness 출시 전 보완 RP-4H1~H6](RESEARCH_HARNESS_HARDENING_ROADMAP_2026-12-19.md). 이전 #56 자동 검수 보고는 유효한 역사적 증거이나 RP-4 최종 수용을 보류한다. 기존 #54 기준선/세로 막대/muted 및 #55 편집 안전성은 유지·재검증, 신규 결함은 재현 후 최소 수정. 숫자·표·파서 안전, 저자/권리와 검토 근거 보존/발행 게이트를 출시 전 필수로 추가하고 문서 표현·목차·그래프 확장은 선별 시행. 비공개 검수 자료는 저장소/Pages/Actions에 올리지 않는다. RP-5A/C 보안 게이트와 PERF1 우선순위는 유지·병행 가능; 실제 구현 및 운영 변경·공식 발행은 별도 승인. 이 문서 반영은 개발 착수/통과가 아니다.

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 후속 출시 준비 통합:** [Boyacto 선별 통합·검수 기준](LAUNCH_READINESS_INTEGRATION_2026-12-19.md) 우선. 최신 RP-3 main `ae2db0e` 기반으로 People 공개 사진 등록/철회 UX·저장 충돌·파일 확인 기록, Studio TSV/서식/undo, 읽기 전용 공개 권한 감시 및 도메인 URL 일치 도구를 통합한다. 코드 후보와 CI/병합/배포 상태는 live HEAD에서 확인. 실제 photo_url migration/사진 공개, Auth 가입 차단·최초 관리자/MFA, DB/Storage 실권한 및 DNS 변경은 미실행·개별 승인. RP-4 원문/JSON/사용자 시안 수용 및 RP-5A/B/C·L0~L6 유지. 원본 PDF 한정 예외 외 실제 검수 자료 공개 금지.

**2026-12-19 #51/#54 후속 실행 기준:** [RP-3 수정·RP-4 수용 인수인계](RP3_RP4_REVIEW_HANDOFF.md). #51 `a09b7ab` 문서 검수 및 CI SUCCESS, main `670d22c`에 병합; Antigravity의 RP-1/2 7/7 자동 검수 보고는 기록으로 수용하되 비공개 원문/JSON 전수 대조와 사용자 시각 수용은 PENDING. #54는 기준선·비강조 범용 기능 및 리뷰 보완 후보(명시적 기준선 문법, 하위 호환, 축·접근성·편집/저장 회귀); 실제 병합/배포·CI 상태는 live 확인. RP-4 4/4는 Antigravity 보고, 상세 실자료 증거/사용자 통합 시안 검수 대기. 다음 작업은 RP-4 수용 및 RP-5A/B/C 운영 준비(개별 승인), RP-6 발행 별도 승인. 이전 Antigravity 대기 지침은 이 사용자 승인 범위의 검수/수정/병합을 막지 않으며, 추가 개발·운영 변경을 자동 승인하지 않는다.

**2026-12-19 후속 기준 — 보안 자문·실자료 진행 최신화:** [RP-5 운영 보안·도메인 실행 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) 우선 적용. main `bb4a7ae` CI/Pages SUCCESS, Draft [#51](https://github.com/pchjesus/sfc-website/pull/51) `ee0a0cc` CI/preview SUCCESS, RP-1/2 자동 검수 보고 완료·최종 수용 대기(비공개 JSON/화면·원문 대조·저장 복구 확인 필요). 운영 DB 읽기 전용 예비 확인: CMS RLS 6/6, Auth/관리자/게시물/미디어 0, sfc-media public, photo_url 없음, 보안 advisor warning 이상 0. main 보호/Rulesets 없음. 자문상 공개 가입 활성은 독립 미확인. RP-5A(가입·MFA·초대/allowlist·main 보호·파일 정책), RP-5B(H0/PERF0), RP-5C(실 JWT/RLS/Storage/복구·독립 보안), 선택적 H1/H2-D(도메인)를 구분. 운영 설정 및 도메인 변경, 실제 발행·PR #51 병합은 이 문서 승인 범위 밖.

**2026-12-19 후속 승인 — 원본 참고자료 예외:** 사용자 공개 저장소 등록 승인에 따라 첫 번째 16페이지 최종 결과보고서 1부만 [GitHub 참고 원본 PDF](https://github.com/pchjesus/sfc-website/blob/a21cde97798466f6988f26ae63b88aa9eac0c01e/reference/research/study-sangsaeng-plus-final-report.pdf)에 보관한다. 브랜치 `reference/pre-foundation-report`, 경로 `reference/research/study-sangsaeng-plus-final-report.pdf`, 원본 Git blob `2a5014353093058eb1bc590e5430e3ef5769b1c2`, SHA-256 `62fd387ef8cb1f86005f5653ead51174dbb011204a083650d57615edc64e5388` (833,853 bytes). 이 파일은 공개 저장소에서 접근 가능하나 Pages 배포 브랜치 main에는 넣지 않는다. 기존 비공개 원본 금지 규칙의 **이 파일 한정 예외**이며, 다른 제출본·검수 JSON·개인정보·미승인 자료는 여전히 공개 금지. 공식 홈페이지 Research 발행, Supabase 등록, L0~L6 및 공동저자/프로그램 권리 확인은 별개이며 RP 구현 착수도 미승인. 다음 작업자는 위 고정 링크에서 원본을 얻어 해시를 확인할 수 있다.

**2026-12-19 후속 결정:** 실제 동일 연구의 두 PDF 판본을 비공개로 수령했다. 첫 콘텐츠는 SFC 창립 전 스터디상생플러스 선행 연구 사례이며 SFC 자체 연구 실적과 구별한다. [RP-1~RP-6 실행 명세](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md)가 향후 변환·검수·공개 순서의 정본이다. v3.0은 L0~L6를 충족한 선행 연구 공개 및 홈페이지 정식 출시로 정의한다. 실제 자체 연구는 학회 활동 이후 별도 발행한다. 이 문서는 계획 승인만 의미하며 RP-1~RP-6 착수·운영 변경·공개 권리/발행 승인은 아직 아니다.

**정본:** [운영 아키텍처·개발 기준선](RELEASE_BASELINE_2026-12-19.md) · [전체 v3.x 로드맵](V3_ROADMAP.md) · [실제 연구 PDF 검수](RESEARCH_PIPELINE_NEXT_STEPS.md). 이 파일의 상태는 2026-12-19 코드 기준으로 최신화했으며, **독립적인 보안·실운영 검증 또는 공식 콘텐츠 발행을 수행한 것은 아니다.**

## 0. 고정 운영 인프라

- **프런트엔드와 배포: GitHub Pages** (`pchjesus/sfc-website`). Cloudflare/별도 호스팅 이전·비교는 더 이상 실행 과제 아님.
- **백엔드: Supabase PostgreSQL(게시물/인물/연구 메타데이터), Supabase Auth(관리자 인증), Supabase Storage(허가된 PDF/사진/첨부 바이너리)**. GitHub 저장소·Actions artifact에 비공개 PDF·운영진 실사진·개인 지원서를 올리지 않는다.
- `www.sfc-research.co.kr`은 **구매/등록 가능성·DNS 연결 미확인인 후보**. 현재 Pages 주소로 v3.0 출시 가능. 사용자 지정 도메인 확정 시 GitHub Pages/TLS·Supabase Auth redirect·기존 링크/개별 URL/검색 정책 별도 검증.
- Supabase Storage에 존재하는 공개 PDF·사진은 **게시글을 비공개로 전환해도 그 자체로 철회되지 않을 수 있음**. 공개 최종본만 공용 버킷, 비공개 검수는 공개 버킷에 저장 금지. private staging 설계·실제 운영 권한 검증·삭제/철회 정책은 별도 승인.
- 실사진은 표시 코드 [PR #47](https://github.com/pchjesus/sfc-website/pull/47)만 완료. `photo_url` 컬럼 후보 SQL은 **미적용**, Studio 사진 등록/삭제 UX와 원본 파일은 없음. 초상권·개인정보 동의 및 RLS/Storage 검증 후 별도 공개 승인.

## 1. L0~L6 기존 수용 기준 및 출시 후 판정

| 게이트 | 완료 수용 조건 | 2026-12-21 상태 | 후속 증거/작업 |
|---|---|---|---|
| **L0 코드/보안 검토** | 현재 main 테스트, 전체 브라우저/모바일·키보드 회귀, 미해결 P0/P1 없음, 실제 권한/Storage 관련 독립 보안 리뷰 | **#68 후보 CI/Preview PASS / 잔여 실환경 보안 미완료** | [전체 CI](https://github.com/pchjesus/sfc-website/actions/runs/50654555713) |
| **L1 실제 배포 확인** | GitHub Pages build/deploy SHA 일치, 사용자 실제 root/7탭/Studio/Reader PDF 직접 열람·캐시·404 확인 | **#68 Pages SUCCESS / 최초 출시 실접속 PASS 보고** | [Pages run](https://github.com/pchjesus/sfc-website/actions/runs/50655123530), 패치 이후 실제 사용자 재확인 별도 |
| **L2 운영 주체·최종 주소·최소 복구** | GitHub/Supabase 운영 책임자, 관리자별 계정·MFA/회수·복구 담당, 백업/비공개 파일 정책, 현 Pages 또는 구매 도메인 결정 | **부분 완료: 최초 관리자·main 보호, MFA/복구 잔여** | [H0/H2](OWNERSHIP_AND_HANDOVER_ROADMAP.md) |
| **L3 진짜 JWT/RLS/Storage** | 익명/비관리/관리자 토큰으로 조회·쓰기·삭제 차단, 예약·비공개 자료/파일 직접 URL, 공개 가입/세션 회수/복구·관리자 수 상한, 실제 PDF 정책 | **부분 완료: 공개 가입 차단 및 익명·관리자 시험 보고, 비관리자 JWT/회수 NOT RUN** | RP-5A/C 승인 후 양성·음성 테스트 |
| **L4 실보고서·권리 확인** | 최종 연구 PDF, 연구자/작성일/자료 기준일, 표·근거/개인정보, 웹 재게시·원본 PDF 재배포 동의 | **첫 연구 소유자 공개 승인 기록** | 동일 연구 1건의 최종본·공개 범위 확인 |
| **L5 AI 변환·편집 실검수** | PDF→외부 AI 프롬프트→RI 0.1 JSON→새 임시글, 숫자/단위/기간/인용/표·차트·원문 페이지 검증, Reader/모바일·수정/복구 | **RP-4H5 7/7 및 사용자 수용 기록 PASS** | [PDF→JSON 계획](RESEARCH_PIPELINE_NEXT_STEPS.md) |
| **L6 게시·공개 승인** | 학회 내용 검수 및 소유자 **별도 공식 발행 승인**, 최종 PDF만 공개 Storage 반영, 비로그인 Reader/PDF/공유/비공개취소, DEMO 표시 전환 | **공식 발행 6/6 현장 검증 보고 PASS** | [출시 기록](V3_LAUNCH_RECORD_2026-12-20.md) |

> **정식 출시 정의:** L0~L6 중 필수 항목에 실제 검증 증거가 있고, 승인된 창립 전 선행 연구 사례를 원래 출처와 함께 발행해 익명 방문자가 웹아티클과 PDF를 정상 열람할 수 있는 상태. SFC 자체 연구 발행은 별도 이정표. `npm test`, 모의 브라우저 성공, Pages 빌드 성공만으로 L3~L6을 완료라 표기하지 않는다.

## 2. 운영 기술 이슈 (출시 전 기준의 역사적 명세 및 후속 위험)

- **RLS·Auth 계정:** 이전 2026-11-28 읽기 전용 검사에서는 CMS 6개 테이블 RLS와 public Storage 버킷 구성을 관찰했으나, **현재 실제 토큰/JWT CRUD·이메일 확인·회수·복구는 미확인**이다. 현행 설정은 재검증해야 하며 과거 DB 빈 상태를 현재 데이터로 단정하지 않는다.
- **비공개 파일/공개 파일 수명:** 기존 public `sfc-media`에 게시 이전 파일을 넣지 않는다. 승인된 공개 PDF와 사진만 올리고, 공개 취소/사진 철회 시 파일 접근·참조·캐시·고아 파일을 점검할 수 있어야 한다. 현재 첨부 운영 흐름이 이를 보장하지 못하면 출시 전 우회 절차 또는 필요한 코드/정책 보완.
- **운영 계정:** 일반 회원 가입이 없는 구조, 최대 3인 superadmin 정책은 유지. 최초 실운영 관리자 생성, 개발자 역할 migration, MFA, 로그인 복구·권한 회수는 각기 별도 승인과 검수 후 시행.
- **백업:** 현재 Studio JSON export는 Auth 계정과 Storage PDF/이미지 원본, 전체 서버 정책을 포함하는 원자적 백업이 아니다. 출시 전 최소 복구 담당/절차·스냅샷/파일 보존 정책을 결정, v3.2에서 격리 복원 및 H3/H4 훈련.
- **실운영 수동 검수:** 브라우저 360/390/768/1440px, 키보드/Escape/포커스/200% 확대/reduced-motion, 공식 7탭·Studio·새 Reader, 모바일 PDF, 캐시/뒤로가기를 사용자 기기에서 점검.
- **개인정보:** 회원/운영진 사진·이름·연락처·완료한 지원서에 대해 당사자 동의·보유 기간·삭제/철회 담당과 외부 공개 여부를 문서화. 우클릭 억제는 다운로드 방지/접근 제어와 다름.
- **실자료 작성:** PDF의 색상·원본 그래프는 자동으로 복제하지 않음. RI JSON에 있는 표/막대만 SFC Reader 디자인으로 재구성. AI 수치 오류를 사람의 원문 대조로 차단.

## 3. 역사적 출시 실행 순서 (완료된 단계 반복 금지)

1. **문서 기준선·Issue #35·PR #44 중복 정리**: 현재 완료 코드(Studio B++ #45/People #47), 아래 출시간 차단과 기록 정리. 문서 PR만 merge, DB/API/도메인 조작 금지.
2. **RP-1~RP-4 / PDF 원문 변환 실검수 1건**(L4→L5)을 사용자 제공 파일과 원문 권리 동의 범위 내에서 비공개 진행. 필요한 표현 개선만 별도 승인. 후속 다른 유형은 선택 검증.
3. **H0/PERF0 읽기 전용 진단 병행**: GH Pages+Supabase 실제 환경 의존성, 요청량/성능/모바일 병목 측정; Cloudflare 전환 계획 없음.
4. **H2 최소 정책 + L3 독립 보안 검증**: 운영 책임/계정/복구/파일 접근 제어를 결정하고 필요시 보완 작업을 브랜치·staging에서 검증, 실계정/SQL/Storage 조작은 매 건 승인.
5. **L6 첫 정식 Research 게시**: 승인된 원문만 공개 Storage 등록→Reader/익명 URL/직접 PDF 확인→DEMO 정리, 실패 복구 확인. 이후 v3.1~3.4 증분 운영.

## 4. 출시 뒤로 미룰 수 있는 개발

- v3.1: 보고서가 쌓이면 기업·산업·유형·기간·저자별 검색/관련 연구.
- v3.2: 검수/승인 이력, 공개본/작업본 분리, People/Activities 동시 CAS, private staging·파일 참조/고아 정리, 전체 미디어·DB 격리 복원.
- v3.3: 실제 운영진 실명·사진/동의, Studio 업로드/교체/삭제, 활동·커리큘럼·모집 확정 자료. 사진은 Supabase Storage에 보관.
- v3.4: 개별 연구 URL·OG·canonical·sitemap·검색 공개상태 동기화, WCAG 2.2 AA·실측 성능.
- RI 0.4 직접 PDF API, H3/H4 조직 이전 실훈련 및 PERF1–4 본격 최적화는 실자료·사용성·위험·비용 근거가 있을 때 별도 결정.

## 5. QA와 운영 승인 분리

- **문서 PR:** source Markdown/상대링크·내용 검수 → GitHub Actions → main/Pages SHA 확인; 문서 변경을 DB/Auth/Storage 실행으로 간주하지 않음.
- **코드 PR:** branch → 정적/단위 → 전체 mock Playwright/시각 → 사용성 검토 → 승인 merge → main SHA + Pages.
- **실제 데이터/인프라:** 사용자에게 대상·변경/권한/백업/롤백을 먼저 보고해 승인받고 실행. 특히 비공개 PDF의 외부 AI 전송, 운영 사진, Storage 공개 설정, 관리자 계정, 도메인/DNS와 첫 공식 발행은 개별 승인.
- 실운영 자료·토큰·실명·PDF·원본 이미지나 개인 지원서를 공개 PR/Actions artifact/README에 넣지 않는다.

## 6. 역사 참고 (기준선 아님)

- 2026-11-28 읽기 전용 DB 카탈로그 확인 기록 및 2026-12-02 [Preflight](V3.0_PREFLIGHT.md) 이력은 해당 시점 자료. 운영 환경을 실측한 최신 보안 증빙이 아니다.
- 2026-12-19 병합 전 `main` `f86b2ac3`: [정적·브라우저 QA](https://github.com/pchjesus/sfc-website/actions/runs/50438400077), [Pages](https://github.com/pchjesus/sfc-website/actions/runs/50438398969) 모두 SUCCESS.
- 운영 소스 역할 분리는 [README](../README.md), 소유권·도메인·복구는 [H0–H4](OWNERSHIP_AND_HANDOVER_ROADMAP.md), 성능은 [PERF0–4](PERFORMANCE_AND_EFFICIENCY_ROADMAP.md) 참조.

## 참고문헌 (APA 7)

- GitHub. (n.d.). *Managing a custom domain for your GitHub Pages site*. https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site
- Supabase. (n.d.). *Row level security*. https://supabase.com/docs/guides/database/postgres/row-level-security
- Supabase. (n.d.). *Storage buckets*. https://supabase.com/docs/guides/storage/buckets/fundamentals
