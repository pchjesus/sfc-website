# SFC 홈페이지 v3.0 공식 출시 기록 (2026-12-20)

**2026-12-21 운영 RPC 완료 (#72):** 병합 전 main `15b18f7`(#74 및 후속 공개 Research 수정 포함). 검증 SQL blob `1616988528a2d05429940b174bca8a0b08ff0190` 운영 설치, 실제 JWT strict 8/8 PASS(실패·부분·미실행 0), 동일 미만료 JWT 권한 회수 및 로그아웃 전후 거부, 실제 자연 만료, private schema 차단, RPC/직접 SQL `27,908,817 bytes` 일치(3/3 DB). 임시 계정·세션·refresh token 0, 기존 관리자 및 Auth 각 1명, 기존 RLS/ACL/DEFAULT PRIVILEGES 보존, 신규 Advisor 경고 0(기존 유출 비밀번호 보호 WARN 1). 소유자 Studio 두 게이지 정상 확인 및 전용 Secret key 폐기·Codex HTTP 시크릿 제거 보고 완료. 공식 Dashboard Usage 수치는 별도 미확인. D4 미적용, #73 별도 검증·승인; 기타 RP-5C·MFA/복구·격리 복원·v3.1~3.4/PERF2·3/H0~H4 유지. 아래 과거 미적용/미검증 상태는 당시 이력이다. [운영 완료 기록](RPC_PRODUCTION_VALIDATION_2026-12-21.md).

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

## 2. L0~L6 최초 발행 당시 판정 (후속 보안 시험 미완료)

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

- **v3.0.1:** #67 Reader 타이포그래피/부제 분리·자동 로그아웃 및 #68 공통 스크롤 진행선·Studio 용량 안내 완료. 아래 후속 기록 참조.
- **v3.0.2 후보:** [관리자 전용 용량 계기판](STUDIO_CAPACITY_MONITORING.md) 설계 완료, 구현/운영 RPC 미승인. MFA 및 비관리자 JWT·권한 회수 검증 우선.
- **운영 마무리:** 운영진(People)·교육과정(Activities)·모집(Recruitment) 실데이터 등록, GitHub·Supabase 2단계 인증(MFA) 활성화, 비관리자 인증 JWT/권한 회수 보완 점검.
- **v3.1~v3.4 로드맵 유지:** v3.1 Library 검색/필터 확장 및 PERF2/3, v3.2 서버 측 검수 강제·다중 관리자 감사로그·격리 백업 복원(H3), v3.3 운영진 실사진(`sql/sfc-people-photo-candidate.sql` 승인 적용), v3.4 개별 연구 SEO·자체 도메인(D0~D7)·WCAG 2.2 AA.

## 4. v3.0.1 통합 배포 기록 (2026-12-21 확인)

- #66 출시 기록 문서 병합 `ca3329d849f812665e6dfde8f65385e0c4c49591`.
- #67 Reader PC 1320px/본문 883px, 본문 PC 15.5px/태블릿 15px/모바일 14.5px, 이중 구분선 정리, 명시적 부제 분리(원문 보존). 기본 임시 로그인에서 홈페이지 이동 시 자동 로그아웃, 로그인 유지 선택 시 세션 유지. 병합 `61eb5013afc0f2a854ccdcb20f9a96d7140498f1`, [CI](https://github.com/pchjesus/sfc-website/actions/runs/50653392585), [Pages](https://github.com/pchjesus/sfc-website/actions/runs/50653391352) SUCCESS.
- #68 공통 7탭/Reader 2px 스크롤 표시 및 ResizeObserver/rAF 갱신, 짧은 페이지 숨김. Studio 계정 관리 → Storage & database에 무료 DB 500 MB / Storage 1 GB 별도 한도, 분기/학기 점검·70/85/95% 내부 권고, 보존 우선·백업/참조 확인·공식 대시보드 링크 추가. 이전 #68 CI 실패는 숨김 진행선 computed transform 판정 오류; 최신 #67 기반 통합 및 테스트 수정 후 최종 후보 `d5c995f785283952ab40fd6f59943714b9c7fe97` [전체 CI](https://github.com/pchjesus/sfc-website/actions/runs/50654555713) / [Preview QA](https://github.com/pchjesus/sfc-website/actions/runs/50654555702) SUCCESS. 병합 `7dcf56df48ca3857fbf4100cb65402bdb59c348e`과 후보 파일 diff 0, main 보호 유지, [Pages](https://github.com/pchjesus/sfc-website/actions/runs/50655123530) SUCCESS; [병합 후 CI](https://github.com/pchjesus/sfc-website/actions/runs/50655125058) SUCCESS.
- 실제 운영 DB/Auth/Storage/게시물 변경은 #68 및 이번 문서 정리에서 수행하지 않음. 직전 읽기 전용 관측: Auth 1/관리자 1/공개 연구 1/PDF 1, People/Activities 0, 사진 컬럼 미적용, CMS RLS 6/6. 용량 관측: DB 클러스터 약 27.87 MB, 프로젝트 파일 0.833853 MB; 공식 조직/기간 평균 아님. 새 조회 때만 현재 수치로 사용. Security Advisor 유출 비밀번호 보호 비활성화 경고 1건 보고, 플랜 지원 및 완화책 검토. 공개 가입 차단/익명 로그인 OFF는 기존 출시 보고 기준이며 이번 문서 작업에서 설정 자체 재조회하지 않음. 브랜치 보호 활성은 재확인, 규칙 세부는 이전 기록 기준.
- RP-5A/C 잔여 보안과 복구는 완료 처리 금지. 실제 사용자 현장 smoke #67/#68 이후 신규 실행은 이번 docs 범위 밖; 기존 출시 당시 6/6과 구분. v3.0.2 계기판은 최소 권한·실 JWT 시험·별도 migration 승인 필요. PERF2/3, v3.1~3.4 유지. 공개된 첫 연구는 창립 전 선행 연구이며 다른 실자료/검수 JSON은 비공개.

## 5. v3.0.2 / v3.0.3 배포 및 운영 RPC 적용 준비 기록 (2026-12-20, 당시 이력)

- **PR #69 (`379ee5b`)**: 운영 기준선 문서 동기화 병합 완료.
- **PR #70 (`7726a9f`, v3.0.2)**: Supabase 무료 플랜 Storage/DB 수동 용량 모니터·수정 이력 포함 참조 보호·읽기 전용 정리 권고 프런트엔드 배포 완료 ([CI #50664465197](https://github.com/pchjesus/sfc-website/actions/runs/50664465197), [Pages #50664463847](https://github.com/pchjesus/sfc-website/actions/runs/50664463847) SUCCESS).
- **PR #71 (`34595d0`, v3.0.3)**: Studio 빠른 안내 3카드·기능 중심 사용 가이드(12개 오류표)·`운영 · 용량 · 계정` 탭 UI 개편 배포 완료 ([CI #50668253512](https://github.com/pchjesus/sfc-website/actions/runs/50668253512), [Pages #50668252086](https://github.com/pchjesus/sfc-website/actions/runs/50668252086) SUCCESS).
- **운영 RPC 준비 상태 (`feat/v3.0.2-production-rpc-readiness`, Draft PR #72, 2026-12-21 독립 검수 보완):**
  - P1-01~03 및 P2 보완 완료: `sql/sfc-usage-rpc-candidate.sql`에 `service_role` 명시적 ACL 회수 및 커밋 전 `aclexplode(proacl)` fail-closed 검사 추가(기존 `DEFAULT PRIVILEGES`·RLS·프런트엔드 4종 무변경), `scripts/verify-usage-rpc-jwt.mjs` 기본 strict/명시 `--partial` 종료 정책·동일 JWT 사전/사후 상태 전환 증거(`--record-pre-state`)·타임아웃·리다이렉트 차단·비밀정보 미출력 및 11종 단위 테스트(`tests/verify-usage-rpc-jwt-unit.mjs`) 추가, `scripts/verify-usage-rpc-local-docker.sh`(`postgres:17.12-alpine`, `127.0.0.1` 바인딩, 실행별 난수)에서 운영 `DEFAULT PRIVILEGES` 재현 포함 PG 17.12 10종 + 로컬 GoTrue/PostgREST strict 6사례 + 경계 3사례 + 롤백 캐시 복귀 PASS.
  - 2026-12-21 ChatGPT 독립 읽기 전용 운영 기준선(PG 17.12, 클러스터 3개 DB 합계 `27,867,857 bytes`, 현재 DB `12,596,915 bytes`, `sfc-media` 1건 `833,853 bytes`, 기존 `auth_leaked_password_protection` WARN 1건, 관리자 1명) 및 15개 적용 전 최종 게이트를 [운영 RPC Runbook](RPC_PRODUCTION_DEPLOYMENT_RUNBOOK.md)에 반영.
  - **운영 DB SQL 적용 및 실운영 JWT 6사례 시험: `NOT RUN`** (ChatGPT 재검수 및 별도 사용자 승인 대기). v3.0.2 전체 운영 검증 완료로 표기하지 않으며, RP-5C 잔여 보안 시험·MFA·백업/격리 복원·v3.1~3.4/PERF2·3/H0~H4 로드맵 유지.


## 6. 2026-12-21 운영 RPC 최종 활성화

**2026-12-21 운영 RPC 완료 (#72):** 병합 전 main `15b18f7`(#74 및 후속 공개 Research 수정 포함). 검증 SQL blob `1616988528a2d05429940b174bca8a0b08ff0190` 운영 설치, 실제 JWT strict 8/8 PASS(실패·부분·미실행 0), 동일 미만료 JWT 권한 회수 및 로그아웃 전후 거부, 실제 자연 만료, private schema 차단, RPC/직접 SQL `27,908,817 bytes` 일치(3/3 DB). 임시 계정·세션·refresh token 0, 기존 관리자 및 Auth 각 1명, 기존 RLS/ACL/DEFAULT PRIVILEGES 보존, 신규 Advisor 경고 0(기존 유출 비밀번호 보호 WARN 1). 소유자 Studio 두 게이지 정상 확인 및 전용 Secret key 폐기·Codex HTTP 시크릿 제거 보고 완료. 공식 Dashboard Usage 수치는 별도 미확인. D4 미적용, #73 별도 검증·승인; 기타 RP-5C·MFA/복구·격리 복원·v3.1~3.4/PERF2·3/H0~H4 유지. 아래 과거 미적용/미검증 상태는 당시 이력이다. [운영 완료 기록](RPC_PRODUCTION_VALIDATION_2026-12-21.md).
