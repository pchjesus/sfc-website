# SFC NAV — 공개 홈페이지 탐색 편의 개선 (NAV-0~NAV-4)

**2026-12-21 v3.0.1 운영 기준:** NAV-0~10 및 #68 공개 7탭/Reader 공통 스크롤 진행선 완료. 기존 2px 주황선 유지, 짧은 페이지 숨김, rAF/ResizeObserver, 4폭 경로 및 동적 높이/리사이즈 회귀 통과. #67 Reader 타이포그래피 유지. 기존 NAV 기능 재구현 금지. [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) · [최신 기준](CURRENT_BASELINE.md). 기능 기준 main `7dcf56d` CI/Pages SUCCESS. 아래 이전 날짜의 상태·계획·검증 증거는 당시 이력이며 현황은 이 항목이 우선한다.

**2026-12-19 현재 상태:** NAV-0~10 코드·mock QA·Pages 완료, 후속 Studio B++ [#45](https://github.com/pchjesus/sfc-website/pull/45) 완료, #35 종료. 아래 NAV→Studio 후보 실행 순서는 역사적 기록이며 재구현하지 않는다. RP-4에서 실제 선행 연구 Home/Research/Reader·직접 링크/검색·4폭 회귀를 비공개로 확인한다. 실제 기기/성능은 미검증. [RP 실행 명세](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md).

2026-12-04 · 학회장 첫 방문 피드백 + 소유자 실행 승인
연결: [V3_ROADMAP.md](V3_ROADMAP.md), [CURRENT_BASELINE.md](CURRENT_BASELINE.md), [Studio UX](STUDIO_UX_ROADMAP.md), [Issue #35](https://github.com/pchjesus/sfc-website/issues/35)

## 목적과 사용자 근거

학회장 피드백: (1) 처음 보는 사람이 원하는 메뉴를 찾기 어렵다, (2) 영문 중심 메뉴는 한국어 또는 한·영 보조 표기가 더 명확하다, (3) Home에서 중요한 메뉴로 바로 이동하는 링크가 필요하다, (4) 모바일은 이미지가 오래 보여서 정보 접근이 느리다.

**목표:** Institutional Finance × Modern Editorial의 승인 디자인, 일곱 개 고유 모션, Hero 사진, 브랜드 카피, 각 탭의 정보 위계는 유지하면서 진입과 탐색의 비용을 줄인다. 실제 사용자 작업 성공률은 후속 현장 검수 대상이며 사용자 발언만으로 계량 효과를 주장하지 않는다.

## 범위 및 우선순위

| 단계 | 변경 | 수용 기준 |
|---|---|---|
| NAV-0 Baseline | 현행 헤더, 전체 화면 모바일 메뉴, Hero 높이, Home 첫 스크롤 구조 파악 | 현재 DOM/라우팅/중복 링크 확인, 재현 가능 기준선 |
| NAV-1 Labels & Menu | 메뉴 한글 우선 표기; 모바일에 작은 영어 보조 라벨; 보이는 ‘메뉴/닫기’ 버튼; 7탭 순서와 목적지 보존 | 7개 항목 모두 한글로 이해 가능, 단독 접근 및 키보드/Escape, 활성 메뉴 표시 |
| NAV-2 Direct Access | Hero 아래 ‘연구 보고서 · 주요 활동 · 모집 안내 · 학회 소개’ 바로가기 4개 | 첫 스크롤에 노출, 기존 hash router 사용, 비공개/샘플 연구를 실제 성과로 오인시키지 않음 |
| NAV-3 Mobile First | 모바일 Hero 높이·텍스트·CTA·슬라이드 조작 재균형; 메뉴는 읽기 좋은 간결한 우측 패널 | 360/390/768/1440px, 세로 방향, 작은 높이 및 reduced-motion에서 가독성과 동작 유지 |
| NAV-4 QA & Release | 신규 정적·브라우저 테스트 + 전체 기존 회귀, 별도 PR, QA 기록, 승인된 main 병합, Pages 배포 | P0/P1 없음, 7탭 시각 및 페이지 동작 보존, CI와 실제 Pages 상태 분리 확인 |

## 의도적으로 하지 않는 것

- 영문 콘텐츠 전체 번역, 학회 기존 슬로건·사진·본문 변경, 애니메이션 전면 삭제, 정보 탐색용 불필요한 추가 카드/탭
- 헤더나 히어로의 브랜드 정체성을 다시 설계하는 일
- 회원 로그인, RLS, DB, Storage, 실제 파일 공개, 도메인/호스팅 이전, PERF 측정과 무관한 리팩터링
- GS건설 보고서 및 미승인 연구 자료의 공개

## RH-C / Studio B+와의 연결

별도 후속 트랙이며 NAV 코드 변경과 섞지 않는다.
- Google Docs/Sheets/Notion의 검증된 *동작 방식*에서 선택적으로 참고: 표 셀 직접 편집, 행·열 제어, 스프레드시트 복사·붙여넣기, 기존 요소 재선택, 차트 데이터와 즉시 미리보기, 적용 전 데이터 보호
- UI 조작 흐름을 참고하는 것이지 Google의 비공개 코드나 디자인을 복제하는 작업이 아니다.
- 기존 Research Importer JSON 0.1, source text, Studio 자동저장/복구/CAS, Reader 공용 렌더러, PDF/권한 보존; 대형 에디터 프레임워크/DB migration 기본 도입 금지
- Issue #35의 수용 기준(3×4 표, 양·음수 4항목, 실패 시 무손실, 4폭, 100+ 회귀)을 유지한다.
- NAV와 별도 브랜치/PR로 검증하고 첫 실제 연구 자료 검수보다 앞서 사용자에게 UI 검수 요청

## 품질 점검

신규: `tests/nav-ux-browser-check.py` (네 폭, 메뉴 inert/열기/닫기/Escape, 한글 메뉴, 홈 바로가기, 라우트, 오버플로, 오류)
기존: `npm test`, 모든 GitHub Actions 정적/브라우저 회귀. 유지 대상은 7개 모션, 사진, Reader, Studio, 권한/공개 가드와 모든 기존 라우트.
실측 사용자 탐색 시간·실제 모바일 기기별 체감은 별도 검증 전까지 NOT RUN.

## 발행 전 공통 순서

**NAV 검증/배포 → RH-C Studio B+ UX → GS건설 PDF 원본 기반 비공개 비교 → 실제 Auth/JWT/RLS/Storage·파일 수명 검증 → 콘텐츠 공개 별도 승인 → v3.0 First Publication**.

H0~H4/PERF0~PERF4는 별도 승인 전 미착수. 2026-12-09 개발자 자문에서 운영과 성능을 검토하되 NAV/RH-C 범위와 혼동하지 않는다.


## NAV-5~NAV-8 — Motion restraint & Home editorial simplification (2026-12-04)

학회장 2차 실사용 피드백 및 소유자 명시적 승인: **홈 Hero의 부드러운 브랜드 연출은 만족스럽지만**, 탭을 전환할 때마다 화면 전체와 여러 카드/설명이 연속적으로 움직이고, 홈 바로가기 아래에 소개·과정·모집 섹션이 반복되어 피로하다.

**판단:** 개별 속도보다 화면 이동·스크롤에서 겹치는 수동 애니메이션의 횟수와 반복이 문제다. 전역 속도를 올리거나 `prefers-reduced-motion`을 무시해서 해결하지 않는다.

| 단계 | 작업 | 수용 기준 |
|---|---|---|
| NAV-5 탭 모션 예산 | Home Hero 사진·카피·슬라이드 연출 유지, 내부 탭에서는 한 번의 절제된 진입만 허용. 같은 탭 재방문에서는 배경·제목·카드 연출 재생 금지 | 홈 정체성 보존, 7개 탭 재방문 시 누적 애니메이션 없음, hash/뒤로가기/포커스 유지 |
| NAV-6 내부 모션 역할 구분 | 스크롤 진입/개별 카드/설명/목록의 수동 등장 효과 제거·축소. 사용자 조작에 대한 즉각적인 상태 피드백(필터/아코디언/도식 선택)은 남김 | 중요한 텍스트·보고서 목록은 즉시 읽힘, 검색/정렬/선택 동작 및 모션 감소 설정 정상 |
| NAV-7 Home 정보 재편집 | Hero → 4개 바로가기 → 대표 연구 1건 → 실제 공개 소식(존재 시) → Footer. 중복되는 Why SFC, 15 weeks, Join strip는 홈에서 제거하되 상세 탭의 실제 정보는 유지 | 홈에서 중복 섹션·유사 CTA 제거, 실제 공개 연구와 SAMPLE/DEMO 명확히 구별, 빈 콘텐츠도 자연스럽게 처리 |
| NAV-8 회귀/시각 검수 | 360/390/768/1440px, 모바일 스크롤, 키보드·reduced-motion, 7탭, 재방문/브라우저 뒤로가기, 목록/Reader·CMS 회귀 | 정적·전체 브라우저 검증, 사용자 조작 가능 미리보기/운영 반영, 메인 병합 뒤 Pages 성공 확인 |

### 개발/병합 원칙

1. 복구 기준은 현재 승인 운영 main `848aebe4b963e15662c164bb41384f9d8161c497` (#37). 우선 **로드맵 문서만 별도 PR로 main 병합**한 뒤 모션·Home 수정용 별도 브랜치/PR에서 패치.
2. 모바일 탐색 패널과 한글 메뉴, Hero 브랜드 사진/카피, 4개 바로가기, Reader, Importer, Studio, CMS 권한/저장은 유지.
3. 이전 v2.8 모션 계약 중 의도적으로 변경되는 항목은 실제 브라우저 **행동 검증**으로 갱신. 테스트를 삭제하거나 임계값을 단순 완화해 성공시키지 않는다.
4. 브라우저 시연은 합성 데이터/모의 CMS로 진행하고 미승인 실제 연구 파일은 공개하지 않는다. GitHub Pages 코드 배포와 실제 보고서 콘텐츠 공개는 별도 승인.
5. 다음 우선 단계는 RH-C Studio B+ [Issue #35](https://github.com/pchjesus/sfc-website/issues/35). 운영 데이터·Auth/RLS/Storage·호스팅·H/PERF 경로는 미변경.


## NAV-5~NAV-8 출시 검증 결과 — 2026-12-04

- 계획: docs-only [PR #38](https://github.com/pchjesus/sfc-website/pull/38) → main `a97a063dac1eacb9069a04ee0cb2ef5f31552d14`
- 코드: [PR #39](https://github.com/pchjesus/sfc-website/pull/39) → main `cf46bb67114663222e63e40616f9468412784250`
- 사전 CI: [통합 QA](https://github.com/pchjesus/sfc-website/actions/runs/47292985718) / [기존 시각 모션 QA](https://github.com/pchjesus/sfc-website/actions/runs/47292985770) **SUCCESS**
- 병합 후: [정적 + 브라우저 QA](https://github.com/pchjesus/sfc-website/actions/runs/47293585800) **SUCCESS**, [GitHub Pages 배포](https://github.com/pchjesus/sfc-website/actions/runs/47293584073) **SUCCESS**, 모두 코드 SHA 동일
- 검증 범위: 네 폭(360/390/768/1440px)의 신규 NAV-5~8 테스트, 기존 탐색/모션/Research/People/Recruitment/Studio·권한 모의 시나리오. 사용자가 조작한 About 도식과 Hero 슬라이드 유지; 재방문 탭의 자동 화면 전환 제거.
- **별도 미실행:** 운영 URL 실제 사용자 기기별 체감/독립 HTTP 응답, 실 Auth/JWT/RLS/Storage, 미승인 연구 원본·공개 검증. Pages workflow 성공이 모든 실사용 문제의 부재를 증명하지 않는다.
- 복구 기준: 직전 NAV-1~4 운영 코드 `848aebe4b963e15662c164bb41384f9d8161c497` 또는 NAV-5~8 계획 병합 직후 코드 `a97a063dac1eacb9069a04ee0cb2ef5f31552d14`(두 커밋 사이 실행 코드 동일).
- 다음 별도 트랙: [Issue #35 Studio B+](https://github.com/pchjesus/sfc-website/issues/35). H/PERF/발행 게이트는 미착수.


## NAV-9 — 첫 탭 진입의 단일 미세 모션 (2026-12-04, 검수 후보)

사용자 피드백: NAV-5~8의 과도한 모션 제거 결과가 다소 밋밋하다. 과거의 긴 시차·다방향·스크롤 등장 효과는 되돌리지 않고, **내부 탭의 최초 진입에만 한 번 부드러운 표현**을 추가한다.

- 범위: About, Research, Activities, People, Recruitment, Updates 6개 공개 탭. Home Hero의 기존 첫 진입/슬라이드는 그대로 유지한다.
- 동작: 탭 내 `page-head`와 첫 번째 **현재 표시되는** 콘텐츠 패널에 동일한 `opacity: .90 → 1`, `translateY(7px) → 0`를 `400ms`, **delay=0**으로 동시 적용. 차례로 등장하거나 서로 다른 방향에서 나타나지 않는다.
- 재방문: 기존 `enteredViews` 방문 기록을 유지하여 탭 전환 시 재연출하지 않음. SPA 새로고침 시만 최초 진입으로 판단.
- 스크롤: 전체 본문은 즉시 표시하고 패널/목록의 scroll reveal을 재도입하지 않음.
- 상호작용: About 4단계 SVG, 필터·정렬·아코디언, Home Hero 컨트롤 동작 보존.
- 접근성: `prefers-reduced-motion`에서는 이 효과를 생략. 360/390/768/1440px, 중단·재방문·focus/overflow·UI 회귀 검사.
- 데이터·권한: RI 0.1, Reader, Studio, Auth/RLS/Storage, 콘텐츠 공개 상태, CMS 저장 체계 변경 없음.
- 배포 정책: **분리 브랜치/PR에서 사용자 미리보기 검수 후** 추가 승인을 받아 main에 병합·Pages 배포. 브랜치/시안의 성공은 실제 운영 배포 성공을 의미하지 않는다.

NAV-9는 이전 NAV-5~8의 철학(정보가 바로 읽히고 이동 피로가 낮은 경험)을 유지하면서 첫인상만 조금 더 유연하게 만드는 작은 UX 조정이다.


## NAV-9 Fade refinement — 최초 진입 투명→표시 (2026-12-04)

사용자 후속 피드백: NAV-9의 `.90 → 1` 불투명도 변화와 7px 상승보다, **처음에는 투명했다가 부드럽게 선명해지는 효과**를 선호함. 이 항목은 앞선 NAV-9 구상의 승인된 **후속 변경**이며 이전 수치가 적용된 상태를 이력으로 보존한다.

- 대상: 내부 6개 탭 최초 방문 시 `page-head` 및 현재 표시된 첫 콘텐츠 패널
- 변경: 두 영역이 같은 순간 `opacity: 0 → 1`로만 **580ms** 페이드인. `transform`, `clip-path`, `delay` 없이 조용히 나타나도록 조정
- 유지: Home Hero 독립 연출, 내부 나머지 콘텐츠 즉시 표시, 재방문 무반복, 스크롤 등장 효과 미사용, About/필터/아코디언 사용자 조작 피드백
- 접근성: `prefers-reduced-motion: reduce`일 때 비필수 진입 효과 생략
- QA: JS 단위·정적, 360/390/768/1440px 브라우저, 화면 동작 및 Studio/Research 회귀. 실제 유저의 편안함은 배포 후 피드백 확인
- 배포: 별도 feature PR CI 확인 후 소유자 승인에 따라 main 반영 및 Pages 배포. 실제 Auth/RLS/Storage·미승인 보고서는 건드리지 않음

복구: NAV-9 첫 구현 main `558eb53ed94ed3c2104f99454f6538d38ab72810`.


## NAV-10 — 재방문 시 같은 부드러운 페이드 재생 (2026-12-18)

사용자가 580ms 투명→선명 효과를 직접 확인하고, 탭 재진입마다 다시 재생하기를 요청함. 이전 NAV-5의 '재방문 시 자동 애니메이션 금지' 규칙은 **이번 NAV-10 요청으로 내부 탭 페이드에 한해 대체**된다.

- 내부 About/Research/Activities/People/Recruitment/Updates: 매번 *다른 탭에서 돌아올 때* 상단 제목과 첫 표시 콘텐츠가 **동시에 opacity 0→1, 580ms**, delay=0, transform/clip-path 없음.
- Home: 최초 진입에서만 기존 사진·타이포 시네마틱 연출을 실행하고, 재진입에서는 Hero 텍스트 레이어만 동일한 580ms 페이드로 표시한다. 슬라이드 컨트롤·사진은 기존대로 유지.
- 현재 활성 탭을 다시 누른 경우는 라우트가 바뀌지 않아 재생하지 않음. 브라우저 뒤로/앞으로 등 실제 라우트 이동 시에는 재생.
- 스크롤 내림/필터 변경/카드 목록은 패시브 재등장하지 않음. `prefers-reduced-motion`은 모두 애니메이션 없이 즉시 표시. 과거 다방향·시차·스크롤 연출 재도입 금지.
- 모든 360/390/768/1440px·7탭·Reader/Studio·Hero 슬라이드·키보드·안정성 회귀. 별도 PR의 GitHub Actions 및 Pages SHA 확인 후 운영 반영.
- 변경 대상은 공개 페이지 애니메이션 코드·캐시 버전·테스트·로드맵으로 제한; 실제 자료 발행/권한/DB/Storage 변경 없음.

복구 기준: NAV-9 정식 운영 main `b361d5884e34e4628d6ebb09b8caa452c9a9feb7`.
