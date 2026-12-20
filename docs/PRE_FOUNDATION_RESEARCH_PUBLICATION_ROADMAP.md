# SFC — 선행 연구 사례 탑재 실행 명세 (RP-1~RP-6)

**2026-12-21 v3.0.1 운영 기준:** RP-1~4 및 RP-4H 수용, RP-6 첫 연구 공식 발행은 출시 기록상 완료. RP-5A/C MFA·비관리자 JWT·회수·격리 복원 잔여. 새 연구 발행마다 권리/원문/검수 승인 반복, 첫 발행 재개발 금지. [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) · [최신 기준](CURRENT_BASELINE.md). 기능 기준 main `7dcf56d` CI/Pages SUCCESS. 아래 이전 날짜의 상태·계획·검증 증거는 당시 이력이며 현황은 이 항목이 우선한다.

**2026-12-19 Boyacto 실자료 추가 발견사항 — 최신 실행 기준:** [Research Harness 출시 전 보완 RP-4H1~H6](RESEARCH_HARNESS_HARDENING_ROADMAP_2026-12-19.md). 이전 #56 자동 검수 보고는 유효한 역사적 증거이나 RP-4 최종 수용을 보류한다. 기존 #54 기준선/세로 막대/muted 및 #55 편집 안전성은 유지·재검증, 신규 결함은 재현 후 최소 수정. 숫자·표·파서 안전, 저자/권리와 검토 근거 보존/발행 게이트를 출시 전 필수로 추가하고 문서 표현·목차·그래프 확장은 선별 시행. 비공개 검수 자료는 저장소/Pages/Actions에 올리지 않는다. RP-5A/C 보안 게이트와 PERF1 우선순위는 유지·병행 가능; 실제 구현 및 운영 변경·공식 발행은 별도 승인. 이 문서 반영은 개발 착수/통과가 아니다.

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 #51/#54 후속 실행 기준:** [RP-3 수정·RP-4 수용 인수인계](RP3_RP4_REVIEW_HANDOFF.md). #51 `a09b7ab` 문서 검수 및 CI SUCCESS, main `670d22c`에 병합; Antigravity의 RP-1/2 7/7 자동 검수 보고는 기록으로 수용하되 비공개 원문/JSON 전수 대조와 사용자 시각 수용은 PENDING. #54는 기준선·비강조 범용 기능 및 리뷰 보완 후보(명시적 기준선 문법, 하위 호환, 축·접근성·편집/저장 회귀); 실제 병합/배포·CI 상태는 live 확인. RP-4 4/4는 Antigravity 보고, 상세 실자료 증거/사용자 통합 시안 검수 대기. 다음 작업은 RP-4 수용 및 RP-5A/B/C 운영 준비(개별 승인), RP-6 발행 별도 승인. 이전 Antigravity 대기 지침은 이 사용자 승인 범위의 검수/수정/병합을 막지 않으며, 추가 개발·운영 변경을 자동 승인하지 않는다.

**2026-12-19 후속 기준 — 보안 자문·실자료 진행 최신화:** [RP-5 운영 보안·도메인 실행 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) 우선 적용. main `bb4a7ae` CI/Pages SUCCESS, Draft [#51](https://github.com/pchjesus/sfc-website/pull/51) `ee0a0cc` CI/preview SUCCESS, RP-1/2 자동 검수 보고 완료·최종 수용 대기(비공개 JSON/화면·원문 대조·저장 복구 확인 필요). 운영 DB 읽기 전용 예비 확인: CMS RLS 6/6, Auth/관리자/게시물/미디어 0, sfc-media public, photo_url 없음, 보안 advisor warning 이상 0. main 보호/Rulesets 없음. 자문상 공개 가입 활성은 독립 미확인. RP-5A(가입·MFA·초대/allowlist·main 보호·파일 정책), RP-5B(H0/PERF0), RP-5C(실 JWT/RLS/Storage/복구·독립 보안), 선택적 H1/H2-D(도메인)를 구분. 운영 설정 및 도메인 변경, 실제 발행·PR #51 병합은 이 문서 승인 범위 밖.

**2026-12-19 후속 승인 — 원본 참고자료 예외:** 사용자 공개 저장소 등록 승인에 따라 첫 번째 16페이지 최종 결과보고서 1부만 [GitHub 참고 원본 PDF](https://github.com/pchjesus/sfc-website/blob/a21cde97798466f6988f26ae63b88aa9eac0c01e/reference/research/study-sangsaeng-plus-final-report.pdf)에 보관한다. 브랜치 `reference/pre-foundation-report`, 경로 `reference/research/study-sangsaeng-plus-final-report.pdf`, 원본 Git blob `2a5014353093058eb1bc590e5430e3ef5769b1c2`, SHA-256 `62fd387ef8cb1f86005f5653ead51174dbb011204a083650d57615edc64e5388` (833,853 bytes). 이 파일은 공개 저장소에서 접근 가능하나 Pages 배포 브랜치 main에는 넣지 않는다. 기존 비공개 원본 금지 규칙의 **이 파일 한정 예외**이며, 다른 제출본·검수 JSON·개인정보·미승인 자료는 여전히 공개 금지. 공식 홈페이지 Research 발행, Supabase 등록, L0~L6 및 공동저자/프로그램 권리 확인은 별개이며 RP 구현 착수도 미승인. 다음 작업자는 위 고정 링크에서 원본을 얻어 해시를 확인할 수 있다.

**2026-12-19 사용자 결정 / 문서 반영 승인. 구현 착수는 별도 결정.**
기준 main: `f0149c0e5133133f8125f925f163ec98292ccb1f` ([CI](https://github.com/pchjesus/sfc-website/actions/runs/50440909283), [Pages](https://github.com/pchjesus/sfc-website/actions/runs/50440908106) SUCCESS). 이후 문서 PR의 새 HEAD와 Actions는 실행 전 다시 확인한다.

## 1. 목적·범위

학회 창립 직전 회장이 공동 수행한 스터디상생플러스 프로그램의 실제 기업재무·가치평가 연구를 **창립 전 선행 연구 사례(Pre-foundation Research)**로 소개한다. 학회 자체의 창립 이후 공식 연구 실적으로 표시하지 않는다. 학술적 평가, 원문 분석 방법·수치·결론 수정, 새로운 연구 수행은 작업 범위 밖이다. 원문과 변환본 사이의 전사·표현·출처·단위 정확성은 검증하되 의심되는 원문 자체 오류는 수정하지 않고 별도 확인 항목으로 남긴다.

동일 연구의 PDF 두 판본이 비공개 대화에서 제공되었다. 16페이지 최종 결과보고서는 공개 승인 대상 원본 후보, 32페이지 제출 서식본은 구조/표현 대조용이다. **게시물 1건, 원본 PDF 1건**을 기본으로 하며, 원문 17개 표·3개 그림과 수식·참고문헌을 인벤토리로 추적한다. 문서에는 원문, 저자 개인정보, 연구 수치, 원본 그래프, 변환 JSON을 포함하지 않는다. 실제 작업자는 위 고정 GitHub 링크에서 승인된 첫 번째 원본을 확보해 해시를 확인한다. 두 번째 판본이 필요하면 비공개 전달을 요청한다. 이 한정 예외 외의 원본 및 검수 산출물을 공개 GitHub 브랜치/PR/Actions artifact/Pages에 올리지 않는다(임시 브랜치도 공개).

## 2. 출시 정의·정보 구조

- **v3.0 — Official Website Launch / First Publication:** 승인된 선행 연구 1건의 웹아티클과 PDF가 익명 방문자에게 제공되고 L0~L6 출시 게이트를 통과한 상태. 학회 자체 연구가 나올 때까지 홈페이지 출시를 미루지 않는다.
- 첫 SFC 자체 연구 발행은 창립 이후 별도 콘텐츠 이정표이며 같은 권리·원문·보안·승인 기준을 적용한다. v3.1 Library는 실제 자료 축적, v3.2~3.4는 기존 운영/정체성/공개 범위 로드맵 유지. 새 버전 번호는 필요 시 별도 결정.
- Research 목록과 Reader에 창립 전 연구라는 출처를 명시하고 Home 대표 연구에서 같은 게시물을 참조한다. 제목/저자/원문 작성일/평가기준일/웹 게시일을 혼동하지 않는다. 기존 Research/Reader/Studio/CMS를 재사용하고 중복 게시·전용 HTML/CSS/JS·특정 보고서 수치 하드코딩을 금지한다.
- 공개 시 학술 연구 목적, 원문 작성 시점, 모형 가정 및 한계가 전달되도록 한다. 투자 권유처럼 보이는 표현을 추가하지 않는다. 원본 내용은 페이지 구분/인쇄용 여백만 웹 구조에 맞춰 재구성하고, 요약으로 전체 본문을 대체하지 않는다.

## 3. 실행 패키지

RP-1/2/4는 #56 재검수 보고 수용(7/7, 4/4), RP-4H 추가 결함 재현·해결/원문 및 사용자 최종 수용 대기. RP-3 #54 및 #55 코드·CI·Pages 완료. RP-5A 진단 완료/실조치 미착수, RP-5B H0/PERF0 핵심 확보/세부 미완료, RP-5C/RP-6 NOT RUN. PERF1 출시 전 우선 후보 및 PERF2/3·RP-5A는 별도 승인 후 병행. [RP-5 상세 실행 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md).

| 단계 | 작업/산출물 | 완료 증거 / 승인 경계 |
|---|---|---|
| RP-1 원본 구조화 (RH-E / RI I-08) | 현재 RI 0.1 스키마·Importer·본문 문법 확인; 두 판본 대조, 비공개 원본 SHA-256/페이지 인벤토리, 제목·저자·작성일·기준일·연구 유형·본문·17표·3그림·수식·출처 매핑, 유효한 RI JSON 및 evidence/issues 검수표 생성 | 원문 페이지·표/그림 번호·단위·기간·표시 수치 추적; 누락/불명확 항목 표시, JSON 형식 검사, 공개권리 미확정 표시. 외부 AI 전송은 별도 승인. |
| RP-2 실자료 Studio/Reader 검수 (RH-E / I-08) | 네트워크 격리 로컬/mock에서 RI JSON 신규 임시글 적용, 편집·붙여넣기·분할 미리보기·재열기·저장/복구·undo·공용 Reader 검수 | 원문 전사 불일치 0건 또는 차단 항목 명시, 미지원 요소 원문 참조로 보존; PC/모바일 실자료 화면은 비공개만. 운영 DB에 임시글 생성하지 않음. |
| RP-3 표현 보완 (RH-C / v3.2 일부 앞당김) | 실제 격차 목록과 우선순위 작성. 신뢰구간·유의성 구분, 비교 기준선, 양음수/미표기 차트값, 수식/캡션/넓은 표 등 필요 기능의 범용 설계 | 수정 필요성이 입증되고 사용자 범위 승인 후 별도 코드 PR; 합성 fixture만 공개 테스트에 사용. 기존 schema 0.1·Markdown·표/막대 문법과 backward compatibility 및 편집 round-trip 유지. 불필요하면 SKIPPED 및 사유. |
| RP-4 비공개 사이트 통합 검수 (RH-D/E) | Home 대표 연구, Research 목록/검색, Reader 전체 본문, 원본 PDF 연결, 선행 연구 출처, 편집 UI 통합. 원문과 같은 게시물 ID/참조 원칙 | 사용자 조작 가능한 격리 검수본(로컬 등 승인된 비공개 환경); 360/390/768/1440px, 키보드/뒤로가기/직접 링크, 모바일 표/PDF 대체 열기, DEMO와 실제 콘텐츠 구분. 공개 Pages 시연 금지. 사용자 시각·콘텐츠 검수. |
| RP-5 운영 준비 (RH-F / L0~L3) | RP-5A 가입·MFA·최초 관리자·main 보호·파일 정책; RP-5B H0/PERF0 읽기 전용; RP-5C 실 JWT/RLS/Storage·복구·독립 리뷰; 선택적 H1/H2-D 도메인. [RP5_SECURITY_AND_DOMAIN_RUNBOOK.md](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) | L0~L3 필수 증거, P0/P1 없음. 실제 계정/DB/Storage 설정·검증 쓰기/복원은 개별 승인. H0에 main 보호/규칙·Actions 의존성 포함. PERF 개선은 실측 증거 있을 때만 별도 승인. |
| RP-6 공식 탑재 (L4~L6) | 공동저자/프로그램 권리·개인정보·재게시 범위 및 내용 확인, 학회와 소유자의 별도 명시 발행 승인 후 최종 PDF만 Supabase Storage 등록, Studio 기존 발행 흐름으로 공개 | 익명 Home/Research/Reader/PDF 직접 URL·공유·모바일 및 DEMO 전환, 비공개/파일 철회·고아 파일/실패 복구 검증; 공개 승인 전 실행 금지. 배포와 콘텐츠 승인 분리. |

## 4. 표현·데이터 검수 규칙

- 원문 표 17개를 표 번호별 체크리스트로 관리(머리글, 행/열, 부호, 소수, 단위, 기간, 주석, 출처). 페이지에 걸친 표는 한 표로 연결; 표 강조/전치는 데이터 변경이 아니다.
- 그림 3개는 원본과 의미를 대조한다. 신뢰구간/유의성 및 기준선 등 현재 막대 문법으로 전달할 수 없는 요소는 지원 여부 먼저 검증. 숫자가 적혀 있지 않은 막대의 정확한 값·신뢰구간을 추정하거나 임의 생성하지 않는다. 원자료를 승인받아 확보하거나 원본 그림/PDF 참조로 보존하고, 불완전한 차트가 원문과 같다고 표시하지 않는다.
- 제목 계층, 문단, 수식, 표/그림 캡션, 참고문헌 및 원문 한계를 보존한다. 원문에 없는 주장·출처·정확한 값 추가 금지. 원문의 수치·논리 자체가 의심되더라도 학술 평가/재계산/수정은 이번 범위 밖이다.
- RI evidence/issues/references가 영구 저장되는 것으로 가정하지 않는다. 실제 대조표와 검수 JSON은 승인된 비공개 위치에 별도 보관; 공개 보고에는 실제 자료가 없는 요약 결과와 검증 상태만 기록.
- Studio/Reader는 기존 공용 렌더러, 기존 저장·자동저장·충돌·복구와 보안 계약 유지. 변경 필요 시 기존 글 및 성격이 다른 합성 보고서에도 회귀 검증한다. 추가 실제 연구 유형 검증은 첫 사례 이후 별도 선택이며 출시 필수 아님.

## 5. 검증·작업 인수인계

- 매 작업 시작 시 main HEAD, PR, Actions, [AGENTS](../AGENTS.md), [현재 기준선](CURRENT_BASELINE.md), [출시 게이트](V3_RELEASE_PREPARATION.md), [파이프라인](RESEARCH_PIPELINE_NEXT_STEPS.md) 확인. 기존 RH/Studio/NAV/People 기능 재개발 금지.
- RP-1~RP-2 결과 보고에는 사용한 SHA/환경, RI schema 검사, 표/그림별 대응표, 원문 검수 상태, 실제 편집/복구 결과, 표현 격차, 다음 수정안과 승인 필요 여부 포함. 미확인 원자료·실환경은 NOT RUN/BLOCKED, 전사 오류는 FAIL; 원문 내용 평가와 구분한다.
- RP-3 이후 코드 변경은 separate branch → npm test → 기존 전체 Playwright + 신규 합성 회귀 → 사용자 검수 → 별도 merge 승인 → main/Pages SHA 확인. 미승인 실제 데이터는 공개 diff/log/artifact/스크린샷에 넣지 않는다.
- RP-5/6은 [H0–H4](OWNERSHIP_AND_HANDOVER_ROADMAP.md), [PERF0–4](PERFORMANCE_AND_EFFICIENCY_ROADMAP.md), L0~L6를 따른다. GitHub Pages + Supabase 구조 유지, Cloudflare 이전 없음. 운영 변경/원본 공개는 개별 승인.
- 이 문서의 main 반영은 **계획 확정만** 의미한다. 다음 실행자는 승인 범위/원본 접근/검수 환경을 보고하고 작업 진행 여부를 다시 확인한다.
