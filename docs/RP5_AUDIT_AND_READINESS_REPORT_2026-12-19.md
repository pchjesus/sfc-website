# SFC — RP-4 통합 검수 요약 및 RP-5A/B/C 운영 준비 감사 보고서 (2026-12-19)

**기준 커밋 (`main`):** `4fd54827eb950bc15d0e26af9f33a811700ea6e6` (`SFC static checks` SUCCESS, `pages-build-deployment` SUCCESS)  
**운영 홈페이지:** `https://pchjesus.github.io/sfc-website/` (`HTTP/2 200`, `last-modified: Sat, 19 Dec 2026 08:23:19 GMT`, `strict-transport-security: max-age=31556952`, `cache-control: max-age=600`)  
**아키텍처:** GitHub Pages + Supabase (Cloudflare 이전 계획 없음)  
**주의:** 본 문서는 **읽기 전용 감사·실측·실행 계획** 보고서이며, 실제 운영 설정/DB migration/계정 생성/도메인 구매/공식 발행은 별도 승인 전 미실행 상태다. 비공개 선행 연구 원문·JSON·검수 HTML은 공개 저장소에 포함하지 않았다.

---

## 1. RP-4 실제 보고서 통합 검수 상태 (요약)

- **Antigravity 재검증 보고 (비공개 격리 모의 환경, `main` `4fd5482` 기준):**
  - 승인 원본 참고 PDF(16p, `reference/pre-foundation-report`) SHA-256 `62fd387ef8cb1f86005f5653ead51174dbb011204a083650d57615edc64e5388` 확인.
  - 비공개 RI 0.1 JSON을 PR #54 최종 명시 기준선 문법(`::ref | 숫자 | 설명 | reference`) 및 `| muted` 비강조 표현으로 정규화.
  - 격리 Studio 회귀(**RP-2 7/7 PASS**: Importer 적용, 분할 프리뷰, 공용 Reader 4폭, Studio B++ 26요소 무손실 재적용, 본문 편집+undo/redo, 임시저장+재열기, 새로고침 `sessionStorage` 복구, 발행 쓰기 0건).
  - 격리 공개 사이트 통합(**RP-4 4/4 PASS**: Home 대표 연구 `PUBLISHED` 표시 및 DEMO 구분, Reader 17표·비강조 막대·세로 기준선·수식·노트·PDF 열기 링크, 360/390/768/1440px 오버플로 0 및 키보드 표 가로 스크롤, Research 아카이브 `PUBLISHED / 1 REPORT`·검색/초기화·직접 링크·뒤로가기·쓰기 0건).
  - 사용자 직접 조작 가능한 비공개 오프라인 Public Reader 및 Studio B++ HTML 시안을 비공개 아티팩트 경로에 생성·오프라인 검증 완료.
- **PENDING:** 비공개 실제 JSON/HTML, 원문 페이지별 전수 대조 및 evidence 8개/issues 7개의 개별 처리 결과를 사용자/독립 리뷰어가 확인. 사용자 실제 화면·원문 최종 수용 승인. 본 PR의 보고는 원자료의 독립 재실행과 동일하지 않다.
- **NOT RUN:** 실 Supabase 저장소 PDF 업로드 및 공식 발행(RP-6, 별도 승인 게이트).

---

## 2. RP-5A — 운영 보안 정비 읽기 전용 진단

### 2-1. `npm run guard:public` 독립 실행 결과 (`4fd5482`, GET-only)

| 점검 항목 | 실측 결과 | 판정 및 의미 |
|---|---|---|
| `project response` | **PASS** | 공개 Supabase 프로젝트 응답 정상 |
| `public sign-up disabled` | **FAIL** | **Antigravity 실환경 재확인 — 공개 회원가입 활성(출시 차단 항목, P0 운영 우선순위; 권한 탈취/침해 확인은 아님)** |
| `anonymous sign-ins disabled` | **UNVERIFIED** | 공개 엔드포인트만으로 확정 불가; Supabase Dashboard에서 직접 확인·차단 필요 |
| `anonymous admins` | **PASS_DENIED** | 익명 조회 거부 확인 |
| `anonymous revisions` | **PASS_DENIED** | 익명 조회 거부 확인 |
| `anonymous unpublished` | **INCONCLUSIVE_EMPTY** | 0건 응답은 RLS 차단 증거 아님 → RP-5C 실데이터 검증 필수 |
| `anonymous future scheduled` | **INCONCLUSIVE_EMPTY** | 0건 응답은 RLS 차단 증거 아님 → RP-5C 실데이터 검증 필수 |
| `anonymous soft deleted` | **INCONCLUSIVE_EMPTY** | 0건 응답은 RLS 차단 증거 아님 → RP-5C 실데이터 검증 필수 |

### 2-2. GitHub 저장소·배포 보안 읽기 전용 점검 (`gh api`)

| 항목 | 현재 관측 | 판정 / 필요 조치 (별도 승인) |
|---|---|---|
| `main` Branch Protection | **HTTP 404 (보호 미설정으로 보고; 조회 권한과 Rulesets도 함께 확인)** | **P1** — PR 필수, 필수 CI(`qa`, `browser`), force push·삭제 금지 설정 필요 |
| Repository Rulesets | `[]` (0건) | Branch Protection 또는 Ruleset 중 하나로 `main` 보호 구성 |
| GitHub Actions 권한 | `enabled: true`, `allowed_actions: all`, `sha_pinning_required: false` | 워크플로 액션 허용 범위 제한/고정 검토 |
| GitHub Pages 설정 | `build_type: legacy`, `main /`, `https_enforced: true`, `cname: null` | HTTPS 강제 활성 확인; `main` 보호 적용 시 Pages/CNAME 호환 확인 필요 |
| 운영자/관리자 MFA·복구 | **NOT RUN (대시보드 확인 필요)** | GitHub·Supabase·(향후) 도메인 등록기관 개인 계정 MFA 및 복구 코드 확인 필수 |
| 최초 관리자 계정·allowlist | **NOT RUN (현재 Auth/관리자 0)** | 공개 가입 차단 후 승인된 초대/생성 경로로 최초 관리자 구성(최대 3명 superadmin) |
| Storage `sfc-media` 정책 | public 버킷(파일 0) | 공개 승인 최종 PDF·승인 인물 사진만 업로드; draft/비공개 파일 업로드 금지 |

### 2-3. `sql/sfc-people-photo-candidate.sql` 적용·검증·롤백 계획 (미적용)

현재 운영 `public.cms_people` 테이블에는 `photo_url` 컬럼이 없다(PR #55 코드가 누락 시 안전 fallback 처리). 실제 적용은 별도 승인 후 아래 순서로 실행한다.

1. **선행 조건:**
   - 공개 버킷의 직접 GET은 RLS SELECT와 별개로 가능함을 전제로, 승인된 사진만 공개 경로에 저장. 익명/비관리자의 쓰기·삭제 거부, 목록 접근 범위, 관리자 전용 쓰기 및 철회·고아 파일 절차를 검증. 비공개 파일은 별도 private 경로 또는 로컬 격리.
   - 게시 대상 인물 본인의 공개 사진 게시·저작권 동의 기록 확보.
2. **적용:**
   - 승인 후 `sql/sfc-people-photo-candidate.sql` 실행 (`alter table public.cms_people add column if not exists photo_url text;`).
3. **적용 직후 검증:**
   - 익명 클라이언트에서 `cms_people` SELECT 시 `photo_url` 반환 및 2회 재요청 fallback이 1회로 감소하는지 확인.
   - 비관리자 JWT로 `photo_url` UPDATE 및 `sfc-media/people/` 업로드 차단 확인.
   - 관리자 Studio에서 합성 테스트 이미지 업로드 → 재인코딩/경로(`people/<uuid>.<ext>`) → 교체 → 삭제 및 고아 파일 정리 확인.
4. **롤백 계획:**
   - 문제 발생 시 신규 사진 업로드 중단(필요 시 승인된 UI/정책 제한), 영향받은 행 ID·photo_url·Storage 파일·참조/체크섬 백업 후 대상별 복구. 공유 참조 및 직접 URL·캐시 확인, 새로 만든 승인된 테스트 객체만 참조 없는 상태에서 정리. 기본은 컬럼 유지 및 해당 행만 복구; 전체 URL NULL 초기화/컬럼 DROP 금지. 컬럼 제거는 데이터가 없거나 복원 검증 완료된 별도 승인된 최후 수단. 실제 복구 리허설 전 성공 보장 금지.

---

## 3. RP-5B — H0 운영 의존성 및 인수인계 감사

| 영역 | 현재 상태 (관측 근거) | 위험 / 제약 | 인수인계 준비도 |
|---|---|---|---|
| **GitHub 소유권** | 개인 계정 `pchjesus/sfc-website` (public) | 졸업 시 개인 계정 종속 위험 | 저장소 Transfer 또는 학회 조직 이전 가능(H4 runbook 구비) |
| **Supabase 소유권** | 단일 프로젝트 (`nnoicikkennbihjdoivt.supabase.co`) | 무료 플랜 7일 비활성 일시정지 위험(`live-public-guard.yml` 월/목 실행으로 모니터링하나 영구 방지 보장 아님), 500MB DB/1GB Storage 무료 플랜 표준 한도(현재 프로젝트 사용량·계약은 별도 확인; https://supabase.com/pricing) | 프로젝트 조직 이전(Project Transfer) 또는 백업 복원 가능(H3/H4) |
| **GitHub Actions & Pages** | `quality.yml`, `live-public-guard.yml`, Pages `legacy (main /)` | `delete_branch_on_merge: false`, `main` 보호 미설정 | 정적 빌드 의존성 없음(순수 HTML/CSS/JS) → 이식성 높음 |
| **외부 SDK / CDN / 폰트 / 이미지** | Supabase JS `2.119.2` (`cdn.jsdelivr.net`), Google Fonts (`DM Sans`, `Noto Sans KR` 각 4굵기), 외부 이미지 4종 (`images.unsplash.com` 1, `images.pexels.com` 3) | 외부 CDN/이미지 호스트 장애·변경 시 시각 자산 영향; 모바일 1800px 원본 전송 비용 | SDK 버전 고정됨; 필요 시 이미지 반응형/로컬 호스팅 검토 가능(PERF1) |
| **URL 및 경로 일관성** | `npm run site-url -- --check` **PASS** (6개 지점 모두 `https://pchjesus.github.io/sfc-website/` 일치) | `admin.html` 내 저장소/Actions 링크는 `github.com/pchjesus/sfc-website` 고정 | `scripts/site-url.mjs`로 도메인/하위경로 일괄 전환·검증 가능 |
| **관리자 권한·복구** | 최대 3명 superadmin 계약, `admin.html` `resetPasswordForEmail`은 `location.origin + location.pathname` 사용 | 개인 계정 비밀번호/OTP 공유 금지 필요; 현재 운영 관리자 0명 | RP-5A에서 개인별 계정·MFA·복구 담당 문서화 필수 |

---

## 4. RP-5B — PERF0 실제 GitHub Pages 성능 측정 결과

### 4-1. 측정 환경
- **대상 URL:** `https://pchjesus.github.io/sfc-website/` 및 `admin.html` (배포 SHA `4fd5482`, `last-modified: Sat, 19 Dec 2026 08:23:19 GMT`) + 격리 Studio 프리뷰(`preview/studio-review/index.html`)
- **브라우저:** Headless Chromium (Playwright), 각 조건 **3회 반복** 측정 (중앙값 및 최솟값~최댓값 범위)
- **모바일 제한 조건:** 뷰포트 `390×844`, CDP Slow 4G (`1.6 Mbps down / 750 Kbps up / 150ms RTT`) + **4× CPU throttling**
- **미측정(NOT RUN):** Lighthouse `Speed Index` (VM 내 Lighthouse CLI 미설치), 실사용자 현장 `INP (CrUX p75)` (실사용 트래픽 부재; 아래 `TBT`는 실험실 지표이며 INP와 동일하지 않음), 실로그인 상태 Studio(RP-5A/5C 게이트).

### 4-2. 조건별 반복 실측 결과 (중앙값 / 범위)

| 조건 (3회 반복) | 요청 수 | TTFB (ms) | FCP (ms) | LCP (ms) | CLS | TBT (ms) | Load (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Desktop Cold** (`1440×900`) | 38 | 14 (12–57) | 516 (468–608) | **516** (468–608) | 0.0014 | 48 (4–106) | 462 (440–652) |
| **Desktop Warm** (`1440×900`) | 47 | 0 | 232 (220–252) | **232** (220–252) | 0 | 0 | 117 (108–118) |
| **Mobile Cold** (`390×844`, 4G+4×CPU) | 38 | 151 (150–152) | 2,360 (2,304–2,452) | **6,272** (6,248–6,324) | 0.0045 | **634** (595–722) | 6,173 (6,153–6,234) |
| **Mobile Warm** (`390×844`, 4G+4×CPU) | 48 | 0 | 424 (416–540) | **424** (416–540) | 0 | 16 (10–67) | 449 (382–582) |
| **Admin Login Cold** (`1440×900`) | 15 | 13 (13–62) | 208 (188–272) | **344** (340–420) | 0 | 0 | 338 (336–418) |
| **Studio 격리 Cold** (`1440×900`) | 1 | 0 | 192 (184–204) | **192** (184–204) | 0 | 12 (9–19) | 153 (143–165) |

### 4-3. 리소스·네트워크·탭 전환·Supabase 쿼리 분석 (Desktop Cold 기준)
- **전송량 구조 (약 716 KiB, Supabase CORS 0-byte 제외):**
  - **이미지 (4건 합계): 472.8 KiB (전체의 ~66%)** — 첫 Hero(`unsplash` `w=1800&q=85`)가 390px 모바일에도 큰 원본을 요청하는 것은 유력한 병목 후보. 개별 Hero transfer bytes/LCP element·request start/end·render delay는 추가 trace로 확인; 전체 이미지 합계를 Hero 단독 용량으로 해석하지 않음.
  - **웹폰트: 93.2 KiB** (decoded 381.1 KiB, `DM Sans` + `Noto Sans KR` 각 4굵기).
  - **애플리케이션 JS (13건): 56.6 KiB** (decoded 146.6 KiB).
  - **Supabase SDK (1건): 48.5 KiB** (decoded 221.4 KiB) — 모바일 4×CPU TBT(634ms)의 잠재 기여 요인; 개별 long-task/스크립트 attribution 미확인.
  - **CSS/기타 (12건): 45.1 KiB** (decoded 152.5 KiB).
- **초기 로딩 Supabase REST 요청 (6건):**
  - `cms_people` **2회 호출** (822ms + 790ms) — 운영 DB에 `photo_url` 미적용으로 1차 요청 실패 후 fallback 재조회 발생.
  - `cms_posts` **2회 호출** (367ms + 777ms) — `cms-public.js` 초기 로드와 `research-platform.js` 아카이브 연결이 각각 조회.
  - `cms_site_settings` (832ms), `cms_sessions` (361ms).
- **전체 7개 탭 전환:**
  - `about` / `research` / `activities` / `people` / `recruitment`: **long task 0건, CLS 변화 0.0000**.
  - `updates` (`cls_delta: 0.0808`), `home` 복귀 (`cls_delta: 0.0689`): 모두 0.1 기준 이내, long task 0건.

### 4-4. 성능 개선 우선순위 분류 (코드 변경 미실행 — 승인 후 별도 브랜치 진행)

| 분류 | 항목 | 근거 및 기대 효과 |
|---|---|---|
| **출시 전 우선 (성능 P2-high / 보안 P0/P1 별개)** | 모바일 Cold LCP 6.272s / TBT 634ms 개선 및 동일 조건 재측정 | 최초 모바일 방문 영향 큼. Warm/PC 양호로 상쇄하지 않음. Field p75 미확인; 보안 게이트와 병행 |
| **출시 전 개선 권장 (PERF1 → PERF2/3 제한적 후보)** | 1) 동일 Hero 이미지 반응형 `srcset`/`sizes`, DPR/크롭·후속 Hero/Featured 로딩 검토<br>2) 아카이브 초기화 지연/조회 재사용 및 SDK 초기화 trace | 1) 동일 조건 3~5회 전후 측정, LCP 2.5s 목표(보장 아님), 화질/모션 유지<br>2) 80개 metadata와 exact count/서버 페이지네이션/산업 스캔은 목적이 다름. 단일 요청 강제 금지. 0/1/6/15/100/405 합성 데이터 정합성·예약/삭제·실패/직접 링크/DEMO 회귀, 실제 개선 입증 후 채택. photo_url migration은 보안·동의 승인 후 적용; 성능만으로 실행 금지. |
| **출시 후 개선 가능 (PERF2/3)** | 웹폰트 굵기 정리(`DM Sans`/`Noto Sans KR` 실제 사용 굵기 검토), `updates` 탭 전환 미세 CLS(0.08) 안정화, 대량 게시물 시 아카이브 스캔 최적화 | 현재 CLS 0.1 미만·데스크톱 0.5초대이므로 v3.1+ 점진 개선 적합 |
| **변경 불필요** | 7탭 구조, NAV-10 모션(long task 0), `admin.html` 및 Studio(LCP 192–344ms, TBT 0–12ms), 호스팅(GitHub Pages) | 실측상 매우 빠르고 안정적 — 리팩터링·프레임워크 전환 불필요 |

---

## 5. RP-5C — 실환경 보안 검증 실행 계획 (RP-5A 완료 및 별도 승인 후)

실제 테스트 계정·데이터 생성은 별도 승인 전 금지하며, RP-5A 완료 후 승인된 합성 테스트 데이터로 아래 3역할 실제 JWT/API 매트릭스를 실행한다.

| 검증 항목 | 익명 (`anon` 키) | 비관리자 인증 JWT | 승인 Superadmin JWT |
|---|---|---|---|
| **게시물 SELECT** | 공개·예약 경과 글만 반환; 초안/미래예약/삭제 글 0건 | 익명과 동일(비공개 노출 0건) | 초안·예약·삭제 포함 전체 조회 |
| **게시물 CRUD / `revisions`** | INSERT/UPDATE/DELETE 및 `revisions` SELECT 거부 | 거부 (RLS 차단) | 생성·수정·예약·비공개·복구·이력 기록 성공 |
| **권한 상승·관리자 테이블** | `cms_admins` 조회/쓰기 거부 | `cms_admins` 자가 승격 거부 | 허용 범위 동작, 최대 3명 상한 유지 |
| **People / `photo_url`** | 공개 인물만 조회(비공개 인물 0건) | 쓰기 거부 | 생성·수정·충돌(0행) 감지·사진 교체/철회 |
| **Storage `sfc-media`** | 공개 승인 PDF/사진 직접 GET, private/draft 직접 접근 차단, 쓰기/삭제 거부; public에 미승인 객체를 저장하지 않음 | 업로드/교체/삭제 거부 | 허용 경로 업로드·교체·삭제 및 철회 후 직접 URL 검증 |
| **Auth / 세션 / 회수** | 신규 회원가입·익명 로그인 거부(`disable_signup=true`) | Studio 진입 차단 | 초대·로그인·비밀번호 재설정·권한 회수 후 실제 JWT/갱신·만료 시점별 차단 확인(즉시성은 실측) |
| **최소 백업·격리 복구** | — | — | DB/Storage/Git 스냅샷 추출 및 격리 환경 복원 리허설 |

*P0/P1 미해결 시 공식 출시 및 RP-6 발행을 차단한다.*

---

## 6. 도메인 연결 (D0–D7) 및 RP-6 출시 준비 점검

- **도메인 미확정 상태 출시 가능성:** 현재 `https://pchjesus.github.io/sfc-website/` 기준 `npm run site-url -- --check` 6곳 일치 **PASS**, HTTPS 강제 활성(`strict-transport-security` 확인) → 자체 도메인 없이도 v3.0 출시 가능.
- **향후 도메인 확정 시 실행·롤백 순서 검증:** `docs/RP5_SECURITY_AND_DOMAIN_RUNBOOK.md`의 **D0(구매/명의) → D1(TXT 소유권 인증) → D2(Pages Custom domain) → D3(DNS A/CNAME) → D4(HTTPS 강제) → D5(`npm run site-url -- https://<도메인>/` + Supabase Site/Redirect URL) → D6(전체 회귀·실기기) → D7(검색엔진)** 및 역순 롤백 절차가 최신 코드(`scripts/site-url.mjs`, `js/cms-admin.js`)와 정합함을 확인.
- **RP-6 게이트:** RP-4 사용자 최종 수용 + RP-5A/5C 실환경 보안 통과 + L4 공동저자/프로그램 권리 최종 확인 + 별도 공개 승인 후 진행.

## 7. 독립 문서 리뷰 및 미측정 범위
- 기준 main #55 CI/Pages SUCCESS, #56 원 감사 문서 CI/Preview SUCCESS. 이 리뷰는 GitHub 소스·보고서 비교이며 실측/실자료 재실행은 하지 않았다.
- PERF0 핵심 Chromium baseline 확보 / 상세 미완료: 샘플별 raw trace/HAR·LCP element attribution/개별 Hero bytes, 도구 버전·위치·DPR·측정 시각, 360/768 및 직접 hash/Reader/PDF 상태, 전체 Lighthouse/Speed Index, Coverage, FPS/모션 trace, 0/1/6/15/100/405 규모별 성능 측정은 미제공 또는 NOT RUN. 측정 전부 완료로 표기 금지. 기존 7탭 long-task/CLS 관측은 보고된 범위만 적용. 탭별 CLS delta는 field CLS p75와 직접 비교하지 않음.
- H0 주요 인벤토리 확보 / 소유권 이전·계정 MFA·복구 담당·비용/사용량·외부 연결/토큰·최소 복구 리허설은 잔여. D0–D7 순서는 문서/코드 정합성 확인이지 실제 도메인 연결/롤백 시험 성공 아님.
- 다음 작업: 사용자 추가 지시 대기. PERF1 이미지 우선 → 근거 기반 PERF2/3, RP-5A 보안 조치 병행(각 승인), RP-4 최종 사용자 수용, RP-5C 실검증, L0–L6 충족·공식 발행 별도 승인. GitHub Pages + Supabase 유지.

---

## 8. 2026-12-20 후속 실측 및 기준선 동기화 (`main` `dca7f5c` · PR #58~#61 반영)

### 8-1. 배포 및 회귀 기준선
- **기준 커밋 (`main`):** `dca7f5c25c74e4cdc4d26a63cb3caaec2c914b21` (PR #58 RP-4H2, PR #59 RP-4H3, PR #60 PERF1, PR #61 RP-4H4 선별 병합)
- **CI / Pages:** `SFC static checks` (#50586786174, `qa` + `browser` 17종 Playwright) **SUCCESS**, `pages-build-deployment` (#50586784773) **SUCCESS**, `https://pchjesus.github.io/sfc-website/` `HTTP/2 200` (`last-modified: Sun, 20 Dec 2026 05:36:55 GMT`, `strict-transport-security: max-age=31556952`).
- **`npm run guard:public` 재확인 (2026-12-20):** `public sign-up disabled` **FAIL (P0 차단 유지)**, `anonymous sign-ins` **UNVERIFIED**, `admins`/`revisions` **PASS_DENIED**, `unpublished`/`scheduled`/`deleted` **INCONCLUSIVE_EMPTY**.

### 8-2. PERF1 실배포 GitHub Pages 5회 공식 재측정 (WP-4)
- **측정 조건:** 2026-12-20 05:49 UTC · Headless Chromium `159.0.8154.6` · DPR 1 · 각 조건 **5회 반복** · 배포 SHA `dca7f5c` · 모바일 제한(`390×844`, CDP Slow 4G `1.6Mbps/750Kbps/150ms` + `4×CPU`). *(PR #60 로컬 측정값과 혼동하지 않고 `4fd5482` vs `dca7f5c` 실배포 Pages끼리만 비교)*

| 조건 (5회 반복) | 요청 수 | TTFB (ms) | FCP (ms) | LCP (ms) 중앙값 (범위) | CLS | TBT (ms) 중앙값 (범위) | Load (ms) | 실제 LCP 요소 |
|---|---:|---:|---:|---|---:|---|---:|---|
| **Desktop Cold** (`1440×900`) | 38 | 14 (12–56) | 428 | **428** (376–680) | 0.0014 | 74 (3–260) | 559 | Hero 1 IMG (`w=1800`) |
| **Desktop Warm** (`1440×900`) | 47 | 0 | 168 | **168** (136–216) | 0 | 0 | 145 | Hero 1 IMG (`w=1800`) |
| **Mobile Cold** (`390×844`, 4G+4×CPU) | 38 | 150 (150–151) | 2,308 | **2,544** (2,508–2,580) | 0.0046 | 685 (665–788) | 4,194 | Hero 1 IMG (`w=960`) |
| **Mobile Warm** (`390×844`, 4G+4×CPU) | 48 | 0 | 316 | **316** (296–368) | 0 | 2 (0–14) | 492 | Hero 1 IMG (`w=960`) |
| **Admin Login Cold** (`1440×900`) | 15 | 15 | 236 | **396** (356–576) | 0 | 0 | 386 | `H1` |
| **Studio 격리 Cold** (`1440×900`) | 1 | 0 | 216 | **216** (204–268) | 0 | 26 (20–44) | 168 | `H2` |

- **모바일 Cold 실배포 전후 비교 (`4fd5482` 3x → `dca7f5c` 5x):**
  - **LCP:** `6,272ms` → **`2,544ms` (-3,728ms, -59.4%)**
  - **Load:** `6,173ms` → **`4,194ms` (-32.1%)**
  - **개별 모바일 이미지 전송량 (CDP `encodedDataLength`):** Hero 1 `w=960` `158,601 B` · Hero 2 `w=960` `56,700 B` · Hero 3 `w=960` `46,793 B` · Featured `w=480` `12,607 B` (합계 `274,701 B` / `268.3 KiB`).
  - **7개 탭 전환 및 Reader 열기:** 7탭 전환 및 Home→DEMO Reader 열기(`478.3ms`, TOC 가시) 모두 **long task 0건**, CLS delta `0.0000~0.0808`.
  - **상위 모바일 Cold long tasks:** `305ms`, `230ms`, `189ms`, `113ms`, `86ms` (4×CPU 초기화 구간).
  - **미측정 (`NOT RUN`):** Lighthouse `Speed Index` (CLI 미설치), 실사용자 현장 `CrUX INP p75` (실험실 TBT와 구분), 실로그인 Studio.
- **PERF2/PERF3 판정:** 모바일 Cold LCP가 목표선(~2.5s)에 도달하고 CLS < 0.1·기능 무결성이 유지되므로, **Supabase SDK 지연·초기 `cms_posts` 조회 통합·웹폰트 굵기 정리(PERF2/3)는 v3.1+로 이관**하고 v3.0 출시를 지연하지 않는다.

### 8-3. RP-4H5 비공개 격리 검증 요약 및 C4/C5 운영 정책
- **RP-4H5 (`dca7f5c` 비공개 격리 재검증 7/7 PASS 보고):** 승인 고정 PDF(833,853B, SHA-256 `62fd387ef...`)의 물리 16페이지(= 표지 1p + 본문 번호 1~15p, Boyacto 15p 표기 차이 규명) 확인; RP-4H3 권리 4항목 미입력/미해결 차단 → 15개 항목 resolve·권리 입력·`sealReview` 확정 → `private-review.json` v1.0 내보내기/재불러오기 → 본문 수정 시 stale 무효화 및 발행 재차단; Reader 17표·145개 `.is-numeric` 셀·2 muted·3 기준선·단일 양수 축(`--axis-zero: 0%`)·계층형 TOC(`metrics` 제외·모바일 접힘)·360/390/768/1440px 및 200% 확대 오버플로 0 확인. **사용자 최종 수용(L5) PENDING**.
- **C4 (`photo_url` 운영 정책):** v3.0 텍스트 약력 중심 출시 시 `sql/sfc-people-photo-candidate.sql` 미적용 유지 가능(v3.3 이관). 향후 적용 후 장애 시에도 일괄 `SET photo_url = NULL` 또는 `DROP COLUMN`을 기본 롤백으로 사용하지 않고, 백업 기반 영향 행·객체 선별 복구 원칙을 유지한다.
- **C5 (로컬 비공개 검수 번들 v3.0 운영 정책):** PR #59의 검수·권리 게이트는 클라이언트/로컬 파일(`private-review.json`) 기반이므로 ① 직접 API 요청 우회 가능, ② 다중 관리자 중앙 이력 부재, ③ 전자서명·신원 보증 부재, ④ 타 기기 복원 필요, ⑤ 동일 URL 원격 첨부 교체 미감지 한계가 존재한다. v3.0은 최대 3명 신뢰 superadmin + 접근 제한된 외부 아카이브에 번들/권리 증빙 보관 + 소유자 명시 승인 절차로 운용하며, 서버 측 DB/RLS/트랜잭션 강제는 **v3.2 이관**한다.

