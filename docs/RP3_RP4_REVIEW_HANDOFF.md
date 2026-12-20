# SFC — RP-3 표현 개선 / RP-4 수용 검수 인수인계

**2026-12-21 v3.0.1 운영 기준:** #54 RP-3 기능, #58/#59/#61 RP-4H 보완 및 사용자 수용·첫 발행 완료 기록. 이전 PENDING은 당시 기록. #67 Reader 배치 및 #68 스크롤 공통화 적용. 새로운 검수 시 최신 소스/공개 승인 범위 재확인. [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) · [최신 기준](CURRENT_BASELINE.md). 기능 기준 main `7dcf56d` CI/Pages SUCCESS. 아래 이전 날짜의 상태·계획·검증 증거는 당시 이력이며 현황은 이 항목이 우선한다.

**2026-12-19 Boyacto 실자료 추가 발견사항 — 최신 실행 기준:** [Research Harness 출시 전 보완 RP-4H1~H6](RESEARCH_HARNESS_HARDENING_ROADMAP_2026-12-19.md). 이전 #56 자동 검수 보고는 유효한 역사적 증거이나 RP-4 최종 수용을 보류한다. 기존 #54 기준선/세로 막대/muted 및 #55 편집 안전성은 유지·재검증, 신규 결함은 재현 후 최소 수정. 숫자·표·파서 안전, 저자/권리와 검토 근거 보존/발행 게이트를 출시 전 필수로 추가하고 문서 표현·목차·그래프 확장은 선별 시행. 비공개 검수 자료는 저장소/Pages/Actions에 올리지 않는다. RP-5A/C 보안 게이트와 PERF1 우선순위는 유지·병행 가능; 실제 구현 및 운영 변경·공식 발행은 별도 승인. 이 문서 반영은 개발 착수/통과가 아니다.

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 후속 출시 준비 통합:** [Boyacto 선별 통합·검수 기준](LAUNCH_READINESS_INTEGRATION_2026-12-19.md) 우선. 최신 RP-3 main `ae2db0e` 기반으로 People 공개 사진 등록/철회 UX·저장 충돌·파일 확인 기록, Studio TSV/서식/undo, 읽기 전용 공개 권한 감시 및 도메인 URL 일치 도구를 통합한다. 코드 후보와 CI/병합/배포 상태는 live HEAD에서 확인. 실제 photo_url migration/사진 공개, Auth 가입 차단·최초 관리자/MFA, DB/Storage 실권한 및 DNS 변경은 미실행·개별 승인. RP-4 원문/JSON/사용자 시안 수용 및 RP-5A/B/C·L0~L6 유지. 원본 PDF 한정 예외 외 실제 검수 자료 공개 금지.

2026-12-19 · 사용자 승인 범위: #51/#54 보완·검증·main 병합 및 배포 준비. 실제 원문/JSON·사용자 검수·운영 변경·공식 발행은 별도 게이트.

## 기준선과 증거
- [PR #51](https://github.com/pchjesus/sfc-website/pull/51) `a09b7abfb7a8b73cb0ce1355672f2e2904f80367` [CI](https://github.com/pchjesus/sfc-website/actions/runs/50456371576), [Preview](https://github.com/pchjesus/sfc-website/actions/runs/50456371532) SUCCESS; 문서 병합 `670d22cb12c96ad9a7680e2cf0a3cce8016298a9`. [실자료 요약](RP1_RP2_REVIEW_REPORT.md): 17표, 26요소, 7/7 격리 자동 검수 보고. 원문 전수 대조·사용자 화면 수용 미완료. PR 설명 SHA와 7/7 최신화.
- [PR #54](https://github.com/pchjesus/sfc-website/pull/54) 원 후보 `5062b8b`, 리뷰 수정 `fa070d9`, 추가 브라우저 검증 `25e4b4b`. 정적·단위/프리뷰 일치 검사는 수정 후보의 CI에서 PASS. 최종 PR HEAD의 전체 CI/Pages 및 병합 상태는 live GitHub에서 확인; 이 문서가 PASS를 선제 선언하지 않는다.
- RP-4 격리 통합 4/4 PASS는 #54 설명에서 보고된 결과이며, 비공개 실행 로그·JSON·HTML 및 세부 시나리오는 현재 리뷰에서 확보하지 못했다. 독립 재실행 및 사용자 검수 대기. 공개 synthetic QA와 실제 데이터는 구분한다.

## RP-3 구현 계약 및 리뷰 보완
- RI schema_version 0.1, 공용 Reader/Studio/저장 본문 유지. 가로·세로 막대의 선택적 기준선과 비강조만 추가. 신뢰구간은 이번 범위 SKIPPED(정확한 원본 상·하한 없음); 미표기 연도·신뢰구간 추정 금지.
- 기준선의 명시적 직렬화: `::ref | 숫자 | 설명 | reference` (최대 1개, label 80자, 유한 숫자). 기존 2~3열 유효 데이터 행을 우선 해석하여 `::ref`로 시작하는 기존 항목명을 보존한다. #54 초기 초안의 `::ref 숫자 | 설명`은 기존 유효 행과 충돌하지 않는 막대그래프에서만 호환 alias로 읽고, 편집 적용 시 명시 형식으로 정규화. 숫자만인 설명·특수문자에는 명시 형식을 사용. metrics의 기존 2~3열 문법 유지, 명시 기준선은 metrics에서 거부.
- 선택적 4열 `muted`는 비강조 의미만 전달; 유의성 등 구체적 의미는 저자 설명으로 명시. 값/항목명 대비 유지, 회색 막대 및 개별 텍스트 상태 제공.
- 기준선 포함 절댓값 최댓값과 하단 설명 일치, 양/음/0의 부호·기준선 위치, 세로 수치 줄바꿈 시 트랙 공통 축 정렬. 편집 항목명/버튼 동기화, 삽입/삭제/이동/undo 시 reference/muted 보존 및 요소 종류 변경 시 소실 경고.
- 추가 회귀: 기존 유효 ::ref 항목명, 명시/초안 형식, 중복·비숫자·metrics 부적합, numeric label·escape, 삽입/삭제/이동, 큰 기준선·4폭·트랙 정렬·실제 모의 저장/재열기, 프리뷰 결정성. 실제 실행 결과는 Actions HEAD로 검증.

## RP-4 최종 수용 체크리스트
- [ ] 승인된 원본 PDF/비공개 RI JSON 및 HTML, SHA/검수 환경, 17개 표/3개 그림/수식/참고문헌 페이지별 대응표 확보. 8 evidence needs_review/7 issues 확인, 원문 수치/문단/단위/출처/한계 일치. 원문 자체 평가/재계산 제외.
- [ ] 실제 데이터로 #54 최종 배포 코드와 동일 SHA의 네트워크 격리 mock에서 importer → 편집/preview → 임시저장/재열기/undo/복구. 명시 기준선 문법으로 필요 시 변환하고 원래 수치·출처/비강조 의미 보존; 그림 2 및 신뢰구간은 PDF 참조.
- [ ] 같은 게시물 ID의 Home Selected Work → Research 목록/검색 → Reader 직접 링크/뒤로가기 → PDF 연결 및 DEMO 구분. 360/390/768/1440px, 키보드·가로 표 스크롤·모바일 PDF 대체 열기. 사용자 조작 가능한 비공개 시안과 4/4 각 시나리오·결과를 확보. 공개 저장소/Pages에 실제 검수본 업로드 금지.
- [ ] 사용자의 실제 화면·원문 수용 승인 후 RP-4 완료 판정. 발견 결함은 최소 수정/회귀 후 보고; 보고서 학술적 내용 수정은 별도 권한.

## RP-5 이후
[RP-5 실행 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) 우선. A1 공개 가입 상태 독립 확인/차단, 관리자 초대·allowlist/MFA 및 main 보호·파일 정책; H0/PERF0 병행 읽기 전용; 실제 Auth/JWT/RLS/Storage/회수·복구/독립 보안 검수; 선택 도메인 D0~D7. 실제 운영 변경은 개별 승인, 첫 공식 발행은 L0~L6 및 공동저자/프로그램 권리 확인 후 별도 승인. 본 문서만으로 RP-5 또는 RP-6를 시작하지 않는다.
