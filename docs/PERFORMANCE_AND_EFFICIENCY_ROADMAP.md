# SFC — Performance & Efficiency (PERF0–PERF4)

**2026-12-21 v3.0.1 운영 기준:** PERF0 핵심 실측 및 #60/#62 PERF1 반응형 이미지·실배포 반복 측정 완료. 모바일 Cold LCP 2.544s(목표 2.5s 근접, field p75 아님), TBT 685ms. PERF2/3 v3.1+ 수요와 측정 근거에 따라 선택, PERF4 후속. #68 공통 스크롤 rAF/ResizeObserver 적용, 신규 성능 실측은 하지 않음. [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) · [최신 기준](CURRENT_BASELINE.md). 기능 기준 main `7dcf56d` CI/Pages SUCCESS. 아래 이전 날짜의 상태·계획·검증 증거는 당시 이력이며 현황은 이 항목이 우선한다.

**2026-12-20 PERF1 구현·배포 및 실배포 5회 공식 재측정 완료 (`main` `dca7f5c`):** [PR #60](https://github.com/pchjesus/sfc-website/pull/60) (`1697c8c`)에서 Hero 3장·Featured 1장 승인 사진에 반응형 `srcset`/`sizes`를 적용해 `main` 배포 완료. 실배포 `https://pchjesus.github.io/sfc-website/` (`dca7f5c`) 대상 Chromium 159.0.8154.6 / DPR 1 / 각 5회 반복 실측(2026-12-20 05:49 UTC): **모바일 Cold(390×844, Slow 4G+4×CPU) LCP `6,272ms` (`4fd5482`, 3x) → `2,544ms` (`dca7f5c`, 5x, 범위 2,508–2,580ms, -59.4%)**, 모바일 이미지 4장 `274,701 B`(268.3 KiB, Hero 1 `w=960` `158,601 B`), CLS `0.0046`; **Desktop Cold LCP `428ms`** (376–680ms), CLS `0.0014`, 7탭·Reader long task 0건. Lighthouse Speed Index 및 실사용자 CrUX INP는 **NOT RUN** 유지. 모바일 Cold LCP가 목표 수준(~2.5s)에 도달하고 CLS < 0.1이므로 **PERF2/PERF3(SDK 지연, 초기 `cms_posts` 조회 통합, 폰트 정리) 및 PERF4는 v3.1+로 이관**한다. 상세 표는 [감사·실측 보고서](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md) 8절 참조.

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 후속 실행 기준:** 자문 수령 및 RP-1/2 자동 검수 보고는 완료, PERF0 핵심 실측 확보/세부 미완료(#56). [RP-5B](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md)로 H0와 읽기 전용 병행 가능(별도 착수 승인). ICN/HSTS 관련 자문은 독립 HTTP 확인되지 않았으며 성능 수치로 간주하지 않는다. 현재 Pages 동일 SHA의 반복 측정 후 필요한 개선만 선정. Cloudflare/호스팅 비교 없음.

**2026-12-19 최신 결정:** GitHub Pages+Supabase 백엔드를 유지하며 **다른 호스팅 이전·성능 비교는 현재 과제에서 제외**한다. PERF0 핵심 측정 확보/세부 미완료, PERF1–PERF4 구현 NOT STARTED. 실제 GitHub Pages에서 속도·리소스·데이터 조회를 먼저 측정하고, 문제가 확인될 때만 디자인을 보존하는 저위험 최적화를 검토한다. [운영 기준](RELEASE_BASELINE_2026-12-19.md) · [v3.x 로드맵](V3_ROADMAP.md).

## 1. 목표 및 범위
기존 R8/v3.4 성능·접근성 목표를 구체화하고 증거에 따라 필요한 부분만 앞당긴다. 디자인 전면 재설계, 일괄 모션 삭제, 파일 수/줄 수 감소 자체, 무조건적인 번들링/프레임워크 전환은 목표가 아니다. 기존 7탭·브랜드 사진·서체·모바일 레이아웃·모션·Studio 저장/권한·공개 콘텐츠 안전성 유지. 파일·함수의 실제 사용 경로와 실패 상태까지 확인한 후 변경한다. RI/H/기존 v3.x와 중복 구현 금지.

## 2. 예비 소스 인벤토리 (2026-12-02)
소스 기준 SHA c919af047004df161c1ca13c20f65714d5251d78 (PR #25). Git tree blob size 및 HTML 참조를 근거로 집계. UTF-8 비압축 원본 bytes, 외부 리소스/네트워크 응답/이미지/SDK 제외. 실제 전송 크기·요청 수·병목 확정값이 아니다.

| 대상 | HTML bytes | CSS 파일/bytes | JS 파일/bytes | 합계 bytes |
|---|---:|---:|---:|---:|
| 공개 index.html | 35,435 | 9 / 134,513 | 12 / 130,257 | 300,205 (293.2 KiB) |
| admin.html | 31,191 | 3 / 52,862 | 6 / 114,115 | 198,168 (193.5 KiB) |

- 이미 구현: 외부 JS defer, 첫 hero fetchpriority high, 후속 이미지 lazy/async, 웹폰트 preconnect/display=swap, 버전 고정 SDK 한 번 로드, 익명/인증 client 분리, 서버 페이지네이션(6개), 목록 metadata/본문 열람 시 조회, PDF 열람 시 src 설정, hero 비활성/화면 밖/숨김 및 reduced-motion 중단. 405행 합성 기능 검증 이력.
- 점검 후보: hero 1800px, About 배경 1600px 등 모바일 이미지 해상도/외부 CDN; DM Sans/Noto Sans KR 각 4 굵기, SDK 네트워크 비용. 첫 공개 load()에서 게시물 최대 80개/설정/공개 인물/세션 병렬 조회 및 archive connect 추가 조회. archive 산업 목록은 400행 단위 최대 10,000행 스캔과 exact count; 실제 규모별 쿼리 비용 검토. CSS 계층과 JS 초기화/리스너/모션 비용은 미측정이며 중복/미사용을 확정하지 않음.
- 기존 R8 QA: [READINESS_G_QA.md](READINESS_G_QA.md) synthetic local LCP 236ms, CLS 0; 외부 네트워크 제한 mock, 실제 Lighthouse/field 결과 아님.
- 미측정: 실제 배포 Lighthouse(모바일/PC), 전송량/압축/요청 수, 전체 상태 Coverage, 저사양 프레임/CPU, 실제 사용자 p75. 외부 실측 증거 확보 전 병목/개선율을 단정하지 않음.

## 3. 단계별 실행 명세
| 단계 | 예정 시기 | 핵심 작업 | 완료 기준 | 상태 |
|---|---|---|---|---|
| PERF0 Performance Audit | 자문 또는 자료 수령 후 승인 | 현재 운영 GitHub Pages baseline, 반복 Lighthouse, HAR/리소스 waterfall, Coverage, 모션 trace, 데이터 요청 및 초기화 분석 | 환경/SHA/URL/도구/샘플별 수치와 병목·미확인 항목·우선순위 보고서, 코드 변경 없음 | 핵심 실측 확보 / 상세 미완료 (#56) |
| PERF1 Lightweight Optimization | v3.0 출시 전 우선 후보 | 측정 근거 있는 반응형 이미지, 압축/크기, 폰트 굵기·subset, 요청 우선순위 및 저위험 지연 로딩 | 동일 조건 전후 이득과 화면 비교, 로딩 실패/후속 hero 전환 포함 회귀 통과 | 구현·실배포 측정 완료 (#60/#62) |
| PERF2 Code Efficiency | v3.0~3.2 | CSS cascade/중복 함수·리스너·초기화, 선택적 지연 실행, 모션 trace 근거 렌더링 개선 | 모든 탭/Studio/동적 상태에서 디자인·기능·접근성 유지; 효과 없는 리팩터링 제외 | v3.1+ 이관 / 미착수 |
| PERF3 Data Scalability | v3.1~3.2 | 초기 조회 범위, 중복 요청, archive count/산업 집계/검색/페이지네이션, Studio 조회 및 대용량 PDF; 필요시 인덱스/쿼리 | 규모별 응답/요청량 및 정확성·공개/권한·충돌 안전 검증; 운영 SQL/인덱스는 별도 승인 | v3.1+ 이관 / 미착수 |
| PERF4 Performance Governance | v3.4 및 장기 | 현재 GitHub Pages 측정 스크립트/CI 성능 예산, 회귀 기준, 사용자 지표와 접근성 | 반복 가능한 측정 기록 및 현실적 예산, 실제 데이터와 lab 분리, 비용/개인정보 검토 | NOT STARTED |

우선순위: 실측 기준선 최우선; 이미지/폰트/초기 조회는 잠재효과 높아 우선 진단, CSS/JS 정리 및 모션은 회귀 위험 고려, DB 규모 문제는 자료 증가 시 검증. 효과·난이도·회귀 위험·작업 비용으로 우선순위를 갱신. 수치 개선 약속 없음. v3.0은 출시 차단 문제만 먼저 해결하고 모든 PERF 단계 완료를 요구하지 않는다.

## 4. PERF0 측정 프로토콜 (핵심 측정 보고 확보, 세부 미완료)
- 동일 커밋/콘텐츠/브라우저 버전, 테스트 위치·장치/viewport·CPU/network throttling·cold/warm cache·실행 시각 기록. 최소 각 3회(가능하면 5회) 반복, 중앙값/범위 및 이상치 설명; 호스팅·외부 CDN 상태 기록.
- 공개 Home/직접 hash·query 진입/Research/Reader/PDF/Activities/People/Recruitment/Updates/About 및 Studio 로그인 화면/격리 mock. PC와 모바일 360/390/768/1440px 포함. 실제 로그인/운영 데이터 테스트는 별도 승인, 사용자 비밀/토큰/HAR의 민감 필드 공개 금지.
- Lighthouse 모바일·데스크톱 LCP/CLS/TBT/Speed Index 및 필요 시 FCP/TTFB; 브라우저 상호작용 trace로 INP 후보/long tasks, FPS, layout/paint/compositing, 전송량/decoded size/요청수/압축·캐시·이미지/폰트/SDK 비용. 로딩, 빠른 탭 전환, 스크롤, 히어로 전환, 저사양/slow network.
- Coverage는 7탭·반응형 breakpoint·메뉴·모달·hover/focus·오류/빈 데이터·권한·Studio 편집 상태를 모두 방문하고 테스트/정적 참조 검토와 결합. 단일 Home에서 미사용이라는 이유로 삭제 금지.
- 합성 데이터 0/1/6/15/100/405 및 더 큰 필요 범위에서 조회 수/응답 크기/지연/검색 정합성과 direct link, 취소·비공개/예약/삭제, 실패·복구/오래된 응답 방지 확인. 실제 쿼리 계획/인덱스는 별도 승인된 환경에서 검증. 공개 목록/Reader의 재조회 및 RLS 보안 약화 금지.
- 실제 Pages 접속 또는 Lighthouse 실패 시 NOT RUN과 사유, 대체 로컬 측정 한계를 기록. field 데이터 부족 시 없음으로 기록; lab 결과를 실제 사용자 결과로 표현하지 않는다.

## 5. 공통 품질 게이트 및 호스팅 연계
기존 v3.4 목표 유지: 실제 사용자 p75 LCP <= 2.5s, INP <= 200ms, CLS <= 0.1. Lighthouse TBT는 INP와 동일 지표가 아님. 충분한 실제 사용자 표본 전에는 lab 결과를 별도 표시. 기준선 확보 후 성능 예산/회귀 허용범위를 합의하고 불안정한 지표로 CI를 무조건 차단하지 않는다.

호스팅은 **GitHub Pages 유지**로 결정됐다. PERF0 이후의 성능 비교는 **같은 Pages 배포 환경·같은 데이터·동일 측정 조건에서 코드/이미지/폰트/쿼리의 변경 전후**만 대상으로 한다. H0/H1은 Pages와 Supabase 의존성 및 선택적 자체 도메인의 경로/redirect를 확인하며, 호스팅 이전·비교·별도 계정 생성은 현재 로드맵에 포함하지 않는다. 현 디자인·보안·모바일 동작이 손상되면 변경을 취소한다.

모든 코드 작업은 별도 브랜치, 작은 변경, 동일 조건 전후 측정, 100개 기존 mock 회귀+신규 테스트, 스크린샷/모션/키보드·모바일 확인, 위험 변경 독립 리뷰, 소유자 검수 및 명시적 main 병합 승인. 효과 미확인·기능/보안 회귀·접근성 악화시 유지/복구. 코드 검증과 실제 운영 계정/자료/DB/배포 변경 승인은 별개. 미승인 원본·비밀·토큰·실제 관리자 HAR를 공개 PR/로그에 저장 금지. 도구 비용·계정·외부 데이터 전송은 별도 승인.

## 6. 참고문헌 (APA 7)
- Google. (n.d.). *Web Vitals*. https://web.dev/articles/vitals
- Google. (n.d.). *Core Web Vitals workflows with Google tools*. https://web.dev/articles/vitals-tools
- Google. (n.d.). *Coverage: Find unused JavaScript and CSS*. https://developer.chrome.com/docs/devtools/coverage
- pchjesus. (2026). *SFC official website* [Source code]. GitHub. https://github.com/pchjesus/sfc-website/tree/c919af047004df161c1ca13c20f65714d5251d78
- pchjesus. (2026). *Readiness G—R8/RC*. GitHub. https://github.com/pchjesus/sfc-website/blob/main/docs/READINESS_G_QA.md
