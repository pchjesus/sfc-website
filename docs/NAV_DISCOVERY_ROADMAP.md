# SFC NAV — 공개 홈페이지 탐색 편의 개선 (NAV-0~NAV-4)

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
