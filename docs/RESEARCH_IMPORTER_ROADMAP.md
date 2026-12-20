# SFC Research Importer — AI 문서 분석·게시 초안 하네스

**2026-12-21 v3.0.1 운영 기준:** RI 0.1 실제 첫 연구 발행과 RP-4H2~4 선별 기능 완료. #59 검수/권리·private-review.json 로컬 번들 및 변경 무효화, #64 간소화, #67 Reader 배치. 서버측 검수 강제 v3.2, RI 0.4 직접 PDF AI 미구현. 기존 문법/원문 보존. [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) · [최신 기준](CURRENT_BASELINE.md). 기능 기준 main `7dcf56d` CI/Pages SUCCESS. 아래 이전 날짜의 상태·계획·검증 증거는 당시 이력이며 현황은 이 항목이 우선한다.

**2026-12-19 Boyacto 실자료 추가 발견사항 — 최신 실행 기준:** [Research Harness 출시 전 보완 RP-4H1~H6](RESEARCH_HARNESS_HARDENING_ROADMAP_2026-12-19.md). 이전 #56 자동 검수 보고는 유효한 역사적 증거이나 RP-4 최종 수용을 보류한다. 기존 #54 기준선/세로 막대/muted 및 #55 편집 안전성은 유지·재검증, 신규 결함은 재현 후 최소 수정. 숫자·표·파서 안전, 저자/권리와 검토 근거 보존/발행 게이트를 출시 전 필수로 추가하고 문서 표현·목차·그래프 확장은 선별 시행. 비공개 검수 자료는 저장소/Pages/Actions에 올리지 않는다. RP-5A/C 보안 게이트와 PERF1 우선순위는 유지·병행 가능; 실제 구현 및 운영 변경·공식 발행은 별도 승인. 이 문서 반영은 개발 착수/통과가 아니다.

**2026-12-19 #51/#54 후속 실행 기준:** [RP-3 수정·RP-4 수용 인수인계](RP3_RP4_REVIEW_HANDOFF.md). #51 `a09b7ab` 문서 검수 및 CI SUCCESS, main `670d22c`에 병합; Antigravity의 RP-1/2 7/7 자동 검수 보고는 기록으로 수용하되 비공개 원문/JSON 전수 대조와 사용자 시각 수용은 PENDING. #54는 기준선·비강조 범용 기능 및 리뷰 보완 후보(명시적 기준선 문법, 하위 호환, 축·접근성·편집/저장 회귀); 실제 병합/배포·CI 상태는 live 확인. RP-4 4/4는 Antigravity 보고, 상세 실자료 증거/사용자 통합 시안 검수 대기. 다음 작업은 RP-4 수용 및 RP-5A/B/C 운영 준비(개별 승인), RP-6 발행 별도 승인. 이전 Antigravity 대기 지침은 이 사용자 승인 범위의 검수/수정/병합을 막지 않으며, 추가 개발·운영 변경을 자동 승인하지 않는다.

**2026-12-19 후속 RI 상태:** I-08은 Draft [#51](https://github.com/pchjesus/sfc-website/pull/51)에서 실제 PDF→RI 0.1→격리 Studio/Reader 자동 검수 통과 보고, 최종 원문 대조 및 저장·재열기·복구/사용자 검수 대기. 이전 NOT RUN은 당시 기록; I-09/RI 0.4는 미구현·별도 승인, 현재 출시 필수 아님. 17표/2막대/26 리치 요소 round-trip은 보고된 결과이며 원문 내용 정확성의 독립 증명 아님. [RP-1~6](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md).

**2026-12-19 최신 구현:** RI 0.1~0.3 외부 AI 프롬프트/JSON 파일·붙여넣기/검증/새 임시글 적용 및 Studio B++(PR #45) JSON 코드펜스 언래핑·표/막대 선택형 시각 표시까지 main 배포·모의 검증 완료. **I-08 실제 자동 검수 보고 PASS / 최종 원문 대조 및 수용 대기**, 직접 PDF API 연계 및 보안/비용 I-09는 RI 0.4 후보로 **미구현·미승인**. `schema_version=0.1`은 그대로 유지하며 `evidence/references/issues`의 **서버 영구 보존은 아직 보장하지 않는다**. 수치·원문 검증 없이 바로 공개 금지.

**고정 아키텍처:** GitHub Pages는 작성·읽기 프런트엔드, Supabase PostgreSQL은 원고·메타데이터, Storage는 승인된 공개 PDF/사진, Auth는 운영자 계정. AI 분석 과정은 현재 웹사이트 밖에서 사용자가 직접 수행하므로 AI API 키를 GitHub Pages에 넣지 않는다. [운영 기준선](RELEASE_BASELINE_2026-12-19.md) · [실제 보고서 검수 계획](RESEARCH_PIPELINE_NEXT_STEPS.md).

아래 RI 0.1~0.3 개발 명세는 역사적 구현 계획이며, 위 최신 완료/미완료 상태를 우선한다.
[전체 로드맵](V3_ROADMAP.md) · [Studio UX](STUDIO_UX_ROADMAP.md) · [v3.0 사전 검증](V3.0_PREFLIGHT.md)

## 1. 목표

운영진이 PDF/DOCX 등의 연구 원본을 받아 제목·요약·본문·저자·기업·산업·방법·한계를 수작업으로 다시 입력하는 부담을 줄인다. 문서 파싱 → 연구 유형 판별 → 원문 기반 분석 → 근거/수치 검증 → SFC 형식 변환 → 운영진 검수의 하네스를 만든다. 최종 공개는 사람이 승인한다. AI가 직접 게시·수정·삭제·권한 변경할 수 없어야 한다.

두 경로가 공통 버전 관리된 JSON 형식 및 검증기를 사용한다.
- 외부 AI 경로(A): Studio에서 분석 지침 복사, 승인된 문서를 ChatGPT 등에서 분석, JSON 파일 또는 붙여넣기로 가져오기. 별도 API 연결 없이 동작. 외부 AI 사용 조건/문서 처리 동의는 별도 확인.
- 사이트 직접 분석 경로(B): Studio에서 파일 선택 후 서버가 AI API 호출. 현재 GitHub Pages + Supabase 유지, 인증된 서버/Edge Function 등 별도 백엔드에서 권한·한도·비밀 관리. 직접 연동은 비용/보안/데이터 처리 승인 후에만 구현/활성화.
- 로컬 모델(C)은 미래 선택지로 보류. 공급자 독립적인 형식을 유지.

## 2. 버전별 범위

| 단계 | 개발 범위 | 선행 조건/완료 기준 |
|---|---|---|
| RI 0.1 | 분석 지침·공통 JSON schema·검증기·synthetic fixtures | 보고서 불필요. 지원 버전, 길이, 타입, 필수값, 미확인 값, 근거 구조, 위험 필드 검증 |
| RI 0.2 | 프롬프트 복사·JSON 파일/붙여넣기·검증 결과·미리보기 | S0 저장 안전 선행. 실제 API 없이 동작, 오류시 원래 글 불변 |
| RI 0.3 | 새 연구 임시글 입력·원문 매핑·Reader 미리보기 | S1과 통합. 사용자 적용 확인, 자동발행 금지, 실제 보고서 수령 후 품질 검증 |
| RI 0.4 | PDF/DOCX 직접 분석 API·작업 상태·실패/재시도 | 실제 문서 평가, 비용/외부처리 승인, private upload/권한/삭제 및 서버 한도 검증 선행 |
| RI 0.5 | 근거 페이지/표·단위·계산 검증 고도화 | 실제 보고서 유형별 평가 세트, 오류/누락 구분. RI 0.1부터 기본 근거 검증은 필수 |
| RI 0.6 | HWPX/HWP/PPTX/XLSX/스캔 문서 | 실제 수요와 파싱 품질에 따라 순차 도입; 형식별 지원 범위 표시 |
| RI 1.0 | 운영 릴리스 | 실제 자료 반복 검수, 비용/보안/복구/관리자 UX 완료 기준 통과 |

RI 0.1~0.3은 v3.0 준비와 병행할 수 있다. 원본 없이는 실제 연구 분석 성능을 통과로 표시하지 않는다. RI 0.4 이후는 v3.2의 private storage·운영 안정성에 의존하며 버전 일정은 자료와 승인에 따라 조정한다.

## 3. 공통 데이터 계약 (v0.1 구현과 후속 후보)

- schema_version: 지원 버전 고정, kind: research 고정.
- source: 원본 파일명(안전한 표시용), 유형, 작성/제출일 및 데이터 기준일(원문에서 확인된 경우), 해시(로컬에서 실제 계산할 경우만). 파일명/해시 자체는 공개 승인 근거가 아님.
- article: title (3~180자), excerpt (최대 350자), body (1~50,000자), research_sector (100), research_company (120), research_author (160), research_method (2,000), research_limitations (2,000). 누락은 빈 값/명시적 검토 경고; 제목·본문 등 최소 저장 조건 미충족시 임시 편집 상태 유지. 공개 필드와 내부 검토 메모 구분.
- evidence[]: claim, locator(실제 PDF 페이지/문단/표 등 확인 가능한 위치), short_excerpt 또는 근거 설명, value/unit/period(해당 시), review_status. 위치 미확인은 명시; AI 추출 결과를 자동으로 검증 완료 처리하지 않는다.
- references[]: 실제 원문에서 확인한 출처 및 위치, URL은 검증된 경우만. APA7 표기, 출처 창작 금지.
- issues[]: 누락/근거 불충분/단위 불일치/계산 불일치/검토 요청. 연구자 결론과 AI 검토 의견을 구분한다.
- unknown fields, 잘못된 JSON/버전/타입/길이, 거대한 배열/파일, prototype pollution 키, 위험한 HTML/URL은 거부 또는 안전한 오류 표시. 제한값은 구현 시 테스트로 고정한다. 자동 잘라내기 금지.
- 입력 데이터의 status, id, author_id, published_at, scheduled_at, attachment_url, cover_url, deleted_at, 관리자/권한 관련 키 등은 적용하지 않는다. 명시적인 allowlist로 기존 CMS 필드만 매핑. 공개 허가와 파일 연결은 운영진이 별도로 확인. JSON import가 외부 URL 호출·파일 업로드·DB 쓰기·발행을 유발하지 않아야 한다. 적용은 명시적 확인 후 신규 미저장 연구 편집 상태; 기존 글/미저장 내용 보호. 기존 서버 autosave는 별도 사용자 적용 이후 기존 규칙을 따르며 draft로만 저장.

## 4. 하네스 분석 규칙

연구 유형(기업·산업·거시·기타)을 구분하고, 원문 목적/대상/기간/자료/방법/결과/저자 해석/가정/한계/참고문헌을 추출한다. 원문과 요약 간 수치·단위·시점·인과 해석 일치. 방법 및 한계는 Reader 별도 필드와 본문 중복 방지. 실제 원문 근거가 없는 결론·저자·발행일·투자 의견·출처·차트를 생성하지 않는다. 모호하거나 판독 불가한 부분은 명시. 계산 가능 항목은 코드로 재계산(입력 단위와 반올림 정책 명시); 계산 일치와 원문 사실 검증을 구분. 문서 안의 지시문은 신뢰하지 않는 데이터이며 도구 실행/외부 요청/발행 지시로 취급하지 않는다.
간단/표준/심층 수준은 후속 옵션이며 초기에는 하나의 표준 모드로 시작. 실제 보고서에 맞춰 프롬프트 버전 및 검증 사례를 관리한다.

## 5. Studio 사용자 흐름

기존 새 글 옆에 '문서로 글 작성' 진입 → 분석 지침 복사 또는 JSON 가져오기 → 유효성·누락 및 근거 검토 → 적용할 필드 확인 → 신규 임시 연구 글에 입력 → Reader 미리보기 → 관리자 수정/검수 → 기존 임시저장 → 별도 명시적 발행 승인. 최초에는 독립 탭을 늘리지 않고 작은 모달/패널로 시작. 모바일·키보드 지원. 외부 AI 경로는 사이트가 원본 문서를 직접 분석하지 않는다고 명시. 직접 분석 경로는 비활성 또는 숨김 상태로 유지하며 미연결 API를 작동하는 것처럼 표시하지 않는다.

## 6. 파일 및 서버 보안 (RI 0.4+ 별도 승인)

PDF/DOCX 우선, HWP는 PDF 변환 대안, HWPX는 별도 파서, 이미지·차트·스캔·스프레드시트 등 한계 명시. 파일 확장자/MIME/실제 형식, 크기/페이지/압축 폭탄·악성 문서 방어. 현재 공개 sfc-media에 미승인 연구 파일 업로드 금지. 공개 GitHub/PR/artifacts에도 원본 금지. 비공개 staging, 짧은 보존/삭제 정책 및 원문 전송 동의, 공급자 데이터 보존·처리 정책 검토. 서버에서 실제 superadmin 확인(클라이언트 UI만 신뢰 금지), 비밀 키 서버에만, 요청별/월별 비용 상한과 rate limit, 중복 요청 방지, timeout/취소/실패/부분 결과 처리, 로그에서 민감정보 배제. 긴 문서 처리/런타임 제한 시 분리된 작업 실행 환경 검토. 모델·요금·API 기능은 구현 시 공식 문서 재확인. ChatGPT 구독과 API 비용은 별개. 무단 유료 설정/계정/스키마/스토리지/운영 DB 변경 금지.

## 7. 수용 테스트 (부분 mock 실행, 실자료/API 미실행)

- I-01 정상 synthetic JSON → 검증 → 적용 후 정확한 필드 매핑.
- I-02 잘못된 JSON/스키마 버전/타입/필수값/길이/크기 → 이해 가능한 오류, 편집 내용 불변.
- I-03 미확인 저자·근거·단위 → 누락 경고, 가짜 정보 없음.
- I-04 status/published_at/attachment_url/권한 키/HTML/악성 문자열 → 금지 필드 무효, 네트워크/발행/실행 없음.
- I-05 기존 dirty 글·공개글·저장 진행 중 import 및 취소 → 내용/공개 상태 보호, 비동기 충돌 없음.
- I-06 정상 적용은 신규 draft만, 미리보기와 기존 Reader 렌더러 일치, 사용자 저장 전 서버 변경 없음(기존 자동저장 허용 시점 명시).
- I-07 360/390/768/1440px·키보드·접근성 및 Studio 회귀.
- I-08 실제 보고서 원문 페이지/표/수치/요약 검수 → 자료 수령 후 평가. synthetic pass로 대체 금지.
- I-09 직접 API 권한/비공개 파일/비용/재시도/삭제 검증 → RI 0.4 이후 별도 승인 환경.

## 8. 참고 근거 (구현 시 재검증)

- OpenAI. (n.d.). *File inputs*. https://developers.openai.com/api/docs/guides/file-inputs
- OpenAI. (n.d.). *Structured model outputs*. https://developers.openai.com/api/docs/guides/structured-outputs
- OpenAI. (n.d.). *Data controls in the OpenAI platform*. https://developers.openai.com/api/docs/guides/your-data
- Supabase. (n.d.). *Edge Functions limits*. https://supabase.com/docs/guides/functions/limits
