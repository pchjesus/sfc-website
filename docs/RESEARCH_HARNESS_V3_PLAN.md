# SFC v3.0 — 범용 Research Publishing Harness 실행 로드맵

**2026-12-19 최신 적용:** 아래 2026-12-03 실행 계획과 Draft #27은 역사적 기준. RH-A~F 코드 및 Studio B++ #45 배포 완료. [#51](https://github.com/pchjesus/sfc-website/pull/51) RP-1/2 자동 검수 보고/CI 성공, 최종 수용 대기. 이후 [RP-1~6](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md), [RP-5](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) 순서와 승인 적용. 승인된 16p 원본 한 개의 reference 브랜치 예외 외 실자료/JSON/검수 결과 비공개 유지.

- 승인/정리: 2026-12-03 (KST)
- 기준: R0~R8 및 Preflight 완료, 운영 기준 main 별도 확인
- 기능 파일럿: `feature/research-harness-v3-pilot`, [Draft PR #27](https://github.com/pchjesus/sfc-website/pull/27)
- 이 문서는 **개발 지시·우선순위**이며 코드 병합·운영 계정 생성·보고서 공개를 승인하는 문서는 아니다.

## 목표 및 원칙

기업·산업·거시·정성·혼합 연구 등 **형식이 다른 원문을 SFC의 일관된 웹 아티클로 재편집**한다. GS건설 관련 최초 수령 보고서는 실사용 검증 사례일 뿐 강제 템플릿이 아니다.

목표 흐름: 원본 PDF → 외부 AI 분석 → RI 0.1 JSON 가져오기 → Studio 편집·원문 대조·검수 → Reader 미리보기 → 별도 승인을 받은 Research 발행 + 선택적 원본 PDF.

기존 Institutional Finance × Modern Editorial 디자인, 7개 고유 모션, CMS·Supabase 구조, Studio 자동저장·복구·충돌 보호, PDF 선택 열람을 유지한다. 정량 자료가 없는 연구에 임의의 KPI·차트를 만들지 않는다. 외부 AI는 검증 완료를 선언하거나 자동 공개하지 않는다.

## RH-A — PR #27 안정화 (가장 먼저)

- PR #27 최신 HEAD와 GitHub Actions 최종 결과, 기존 main과의 변경 파일·위험을 확인한다.
- `js/research-rich.js`의 본문 50,000자, 표 8열·60행, 지표 8개, 막대 16개 제한을 지키되 **초과 내용을 조용히 잘라내거나 일부만 표시하지 않는다.** 유효하지 않은 데이터는 검수 경고로 명시하고 안전한 원본 보존/수정 경로를 제공한다.
- 잘못된 숫자, 음수·소수, 누락·긴 문자열, 미완성 블록, HTML/script/URL 입력에 대한 fail-closed 처리. 텍스트·표·그래프를 통해 임의 코드/네트워크 요청이 실행되지 않도록 한다.
- 기존 Research·비Research 렌더링 호환, Studio·공개 Reader 동등성, 모의 preview 생성의 결정성 검증.
- 완료: 정적·단위 테스트 및 기존 브라우저 모의 회귀 PASS, 오류 재현/수정 기록, P0/P1 없음. 코드 병합은 사용자 UI 검수 및 명시적 승인 이후.

## RH-B — 보고서 범용 변환 및 근거 검수

- RI JSON 0.1을 우선 유지한다. 원문 제목·저자·작성일·데이터 기준일·연구 질문·배경·방법·결과·해석·한계·참고문헌 중 실제 원문이 지원하는 부분을 추출한다.
- 목록은 고정 웹 목차가 아니라 **정보 검수 항목**이다. 연구 유형에 따라 구성/문장/컴포넌트를 선택한다.
- 단위·기간·원문 페이지/표 위치와 계량분석 유의성·추정치/관측치·인과적 표현·사후 자료 사용 여부를 검토한다. 원문 근거/AI 변환/편집자 의견을 분리하고 미확인 항목은 `issues`로 남긴다.
- 기업·산업·거시·정성·혼합 및 자료 부족의 합성 문서로 테스트한다. 직접 AI API, 운영 DB migration은 별도 승인 없이 도입하지 않는다.

## RH-C — Studio 연구 작성 UX

- 기존 편집·저장/복구/undo/redo를 유지한다. 작성자가 내부 지시문을 외우지 않도록 표·지표·그래프·주의사항·인용·수식 **삽입 및 수정 UI**를 제공한다.
- 표 행/열, 값·단위·기간·그래프 레이블 입력 검증 및 오류 위치 표시. 선택 영역/커서 위치에 안전하게 삽입하고 기존 입력을 덮어쓰지 않는다.
- RI 가져오기 필드 선택, 근거 대조 및 로컬 검수 파일 내보내기 유지. 기존 evidence는 운영 DB에 자동 영구 저장되지 않음을 명시한다.
- 저장 실패·복구·계정 변경·동시 수정·미검증 초안 상태를 테스트한다.

## RH-D — 실제 Research Reader, Archive, Home

- PDF가 없어도 독립적으로 읽히는 연구 아티클을 목표로 한다. 표·그래프·수치·한계·출처가 접근 가능하고 모바일에서도 정상 작동해야 한다.
- 표 가로 스크롤·키보드, 차트 대체 텍스트/수치, 명시적 단위·기간·기준일, 중복된 연구방법/한계 제거.
- PDF 원본은 필요시 열람/새 창 미리보기; 초기 로딩에 강제 포함하지 않는다.
- 공개 보고서 0/1/5/20+편의 정보량에 맞춰 Research 검색·정렬·분류·페이지네이션 가시성을 조정한다. Home의 Selected Work는 기존 시각적 위계·모션을 보존하면서 실제 보고서와 연계한다.

## RH-E — 실제 보고서 및 범용성 검증

- 최초 GS건설 보고서로 연구 선택 근거, 회귀분석과 인과해석 구분, WACC·DCF·시나리오, 가정과 한계, 평가시점/사후 자료 구분, 저자와 SFC 전신 프로젝트 맥락을 검수한다.
- 원문과 웹 수치·단위·출처 대조, 웹 본문만으로 읽기 가능, 승인된 경우 PDF 원본 접근 테스트.
- 별도 합성 정량/정성/산업/거시/혼합형으로 컴포넌트 과잉 및 변환 누락을 검사한다.
- **실제 보고서·변환본·실명·미승인 수치를 공개 브랜치, mock, Actions artifact에 넣지 않는다.** 원본 및 연구 검수팩은 별도 비공개 경로에서만 관리한다.

## RH-F — QA와 v3.0 발행 게이트

- 각 PR마다 `npm test`, 기존 100개 mock 시나리오와 신규 테스트, PC/모바일 360·390·768·1440px, 200% 확대·키보드·reduced-motion, 7개 탭 회귀 수행.
- 기능 검증은 mock과 실제 운영을 분리한다. 실제 Auth/JWT/RLS/Storage, 공개 버킷 파일 잔존, 예약/비공개/게시 취소, 계정 권한·복구는 **별도 승인을 받은 환경**에서 실증해야 한다.
- 공개 콘텐츠 승인과 코드 배포 승인은 별개의 게이트다. 운영 계정·Storage 업로드·실제 보고서 발행·main 코드 병합은 모두 개별 승인 후 진행한다.
- 필요시 Codex 독립 코드/보안 리뷰. 실패·미완료는 `NOT RUN`으로 기록하고 통과로 간주하지 않는다.

## 실행 순서와 PR 운영

1. 기존 [PR #27](https://github.com/pchjesus/sfc-website/pull/27)의 RH-A 안정화 및 브라우저 검증. 사용자 검수 전 main 코드 병합 금지.
2. RH-B 범용 콘텐츠 변환 품질·근거 테스트.
3. RH-C Studio 편집 UX 및 저장 안정성.
4. RH-D Reader·Research·Home 정비.
5. RH-E 실제 연구·합성 연구 종합 검수.
6. RH-F 실환경 출시 게이트(각 항목 별도 승인).

가능하면 기능별 작은 PR로 쪼개고 브랜치 → QA → 사용자 확인 → 승인 → main/Pages 순서를 따른다. 품질 문제는 상위 단계에서 먼저 해결하며 필요 없는 기능·설계·새 프레임워크는 도입하지 않는다.

## 기존 로드맵과의 관계

RH는 기존 Research Importer·Studio UX·v3.0 First Publication을 실자료 기준으로 보완한다. v3.1 Library의 자료 증가 대응, v3.2 Editorial Operations의 동시 편집/권한/복원, v3.4 Public Reach의 고유 URL/SEO/성능과 단계적으로 연결한다. R0~R8 완료 기능을 다시 구현하지 않는다.

H0~H4 Ownership & Handover, PERF0~PERF4 Performance & Efficiency는 **별도 승인 전 미착수**. 2026-12-09 개발자 boyacto 자문을 거쳐 큰 구조 변경의 필요성을 검토하되, 본 RH 파일럿을 이유로 프레임워크 전환·호스팅 이전·도메인 구매·유료 API·운영 권한 변경을 시작하지 않는다.

## 최종 수용 기준

운영진이 다양한 연구를 **외부 AI 분석/JSON 가져오기 → 원문 대조 → 웹 편집/표·그래프 추가 → 실제 Reader와 동일한 미리보기 → 안전한 임시저장 → 최종 검수 → 명시적으로 승인한 발행 → 선택적 PDF 열람**의 순서로 처리하고, 정보의 무단 변경·수치 누락·미승인 공개가 발생하지 않아야 한다.


## 2026-12-03 feature-stack execution update

The attached task instruction authorizes sequential RH-A–RH-F implementation and
Draft PRs without stage-by-stage confirmation. Main feature merge, operating Pages,
real source publication and production changes remain prohibited. Review the
[stage evidence, tests, raw lab samples and remaining gates](RESEARCH_HARNESS_QA.md).
Existing #27 is RH-A, #30 is RH-B/C (base pilot), #31 is RH-D (base BC); final
RH-E/F Draft #32 stacks above D. Original report reconciliation is NOT RUN because the source
is unavailable here; six wholly synthetic research forms are tested instead.
