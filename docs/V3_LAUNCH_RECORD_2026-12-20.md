# SFC 홈페이지 v3.0 공식 출시 기록 (2026-12-20)

- **출시 기준 커밋 (`main`):** `c45e3de6cd118ff245fc202d9dd7a21f19bf6ce1` (PR #58~#65 병합 완료)
- **운영 홈페이지:** `https://pchjesus.github.io/sfc-website/`
- **GitHub Pages 배포:** `pages-build-deployment` (#50643527018) **SUCCESS** (`HTTP/2 200`, `strict-transport-security: max-age=31556952`)
- **운영 아키텍처:** GitHub Pages + Supabase (PostgreSQL / Auth / Storage) — Cloudflare 이전 없음, 자체 도메인 연결은 선택(후속)
- **첫 공식 발행 콘텐츠:** 창립 전 선행 연구 사례 1건 (`#post-3bbac3c1-a7b6-4436-ab49-9058dc47deb5`, 승인 16p PDF 첨부 `833,853 bytes`, 창립 이후 SFC 자체 연구 실적과 구분 명시)

---

## 1. 출시 기준 포함 주요 PR (#51~#65)

| PR | 내용 | 상태 |
|---|---|---|
| **#51 / #54** | RP-1·RP-2 실자료 구조화 보고서 / RP-3 막대그래프 비교 기준선(`::ref`)·비강조(`muted`) | `main` 병합 완료 |
| **#55 / #56 / #57** | People 사진 보호·Studio 편집 안전성·`guard:public`·`site-url` / RP-5 감사·PERF0 / RP-4H 로드맵 | `main` 병합 완료 |
| **#58 (RP-4H2)** | 모바일 표 숫자 셀(`.is-numeric`) 비분절, 깨진 표·JSON 행/열 진단, `Data:`/`p<0.05` 비오탐·XSS 방어, 단일 상한 | `main` 병합 완료 |
| **#59 (RP-4H3)** | 권리 4항목 분리, 검수 큐·빈 `review_status` 차단, SHA-256 지문 비공개 `private-review.json` 번들, stale 무효화 | `main` 병합 완료 |
| **#60 (PERF1)** | Hero·Featured 승인 사진 반응형 `srcset`/`sizes` → 실배포 Pages 5회 모바일 Cold LCP `6,272ms → 2,544ms` (-59.4%) | `main` 병합 완료 |
| **#61 (RP-4H4)** | 계층형 TOC(`metrics h3` 제외·모바일 접힘), 천단위 쉼표·단일 부호 축, 안전한 `**strong**`·표 메타, 참고문헌 선택 삽입, CI 17종 보완 | `main` 병합 완료 |
| **#62 / #63** | `dca7f5c` 기준선·PERF1 5회 실측·C4/C5 정책 반영 / 운영진용 실전 매뉴얼(`STUDIO_OPERATOR_GUIDE.md`) + 오류 11종 대조표 | `main` 병합 완료 |
| **#64 / #65** | 로그인 기본 `sessionStorage`(탭 종료 시 로그아웃)·`로그인 유지`/`이메일 기억`, 검수 3단계 간소화·일괄 해결·휴지통 화면 전환, Studio `사용 가이드` 팝업 및 친절한 오류 안내 | `main` 병합 완료 |

---

## 2. L0~L6 출시 게이트 최종 판정

| 게이트 | 판정 | 실증 근거 / 비고 |
|---|---|---|
| **L0 코드·회귀** | **PASS** | `npm test` + GitHub Actions `qa` & `browser`(17종 Playwright) SUCCESS |
| **L1 실배포 확인** | **PASS** | `pages-build-deployment` (#50643527018) SUCCESS, 실배포 익명 PC·모바일(360/390/1440px) 7탭·Reader·404 확인 |
| **L2 운영 주체·보안(RP-5A)** | **PARTIAL PASS (MFA 후속)** | Supabase 공개 회원가입 차단(`guard:public` `PASS public sign-up disabled`, `EXIT 0`), 익명 로그인 OFF, Redirect URL 설정, 최초 관리자 SQL bootstrap 및 로그인 확인, GitHub `main` Branch Protection(`qa`/`browser` 필수, force-push/삭제 금지) 설정. **GitHub·Supabase 2단계 인증(MFA)은 소유자 요청으로 후속 적용 예정.** |
| **L3 실환경 보안(RP-5C)** | **PASS (익명·관리자) / 일부 NOT RUN** | 실서버 익명 `cms_posts` 초안 조회 `0 rows`, `cms_admins`/`revisions`/쓰기 `401`, `sfc-media` PDF 업로드 `403 RLS`, 공개 가입 `422` 차단 및 관리자 Studio 생성/휴지통/영구삭제/발행 확인. **비관리자 인증 JWT·권한 회수 실측은 후속 과제.** |
| **L4 실보고서·권리** | **PASS (소유자 확인)** | 승인 16p 최종 PDF(`833,853 bytes`, SHA-256 일치) 첨부, 소유자 결정에 따라 공동저자 표기 조정 및 창립 전 선행 연구 고지 반영 |
| **L5 실자료 검수·수용(RP-4)** | **PASS** | `dca7f5c` 격리 RP-4H5 7/7 PASS + 소유자 비공개 시안 최종 수용 승인 |
| **L6 공식 발행·현장 검증(RP-6)** | **PASS (6/6)** | 익명 실배포 검증: Home `PUBLISHED / SFC RESEARCH`(DEMO 전환), Reader 17표(145 숫자 셀)·`muted` 2·기준선 3·TOC 38·오류 0, `sfc-media` PDF `HTTP 200` `application/pdf` `833,853 bytes`, Research `PUBLISHED / 1 REPORT`·검색·직접 링크·뒤로가기, 360/390/1440px 오버플로 0, `admin.html` 익명 차단 |

---

## 3. 출시 후 후속 과제 (v3.0.1 및 v3.1~v3.4)

- **v3.0.1 (출시 직후 UX 다듬기 후보):** Research Reader 타이포그래피 계층 개선(긴 한국어 보고서 `h1` 크기 축소, `.cms-post-head`/`.reader-overview` 이중 구분선 정리, 본문 `p/li` 가독성 크기 상향 등 — 별도 승인 후 PR).
- **운영 마무리:** 운영진(People)·교육과정(Activities)·모집(Recruitment) 실데이터 등록, GitHub·Supabase 2단계 인증(MFA) 활성화, 비관리자 인증 JWT/권한 회수 보완 점검.
- **v3.1~v3.4 로드맵 유지:** v3.1 Library 검색/필터 확장 및 PERF2/3, v3.2 서버 측 검수 강제·다중 관리자 감사로그·격리 백업 복원(H3), v3.3 운영진 실사진(`sql/sfc-people-photo-candidate.sql` 승인 적용), v3.4 개별 연구 SEO·자체 도메인(D0~D7)·WCAG 2.2 AA.
