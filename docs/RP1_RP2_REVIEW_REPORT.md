# SFC — 선행 연구 사례 RP-1·RP-2 비공개 검수 보고서 (2026-12-19)

> **문서 성격:** [RP-1~RP-6 실행 명세](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md)에 따른 **RP-1(원본 구조화) 및 RP-2(격리 Studio/Reader 검수)**의 요약 검증 보고서이다.
> **비공개 경계 준수:** 본 문서와 이 브랜치에는 원문 전문, 저자 실명, 원문 연구 수치, 원본 그래프, 검수 JSON을 포함하지 않는다. 실제 변환 JSON과 격리 검수용 파일은 비공개 로컬/아티팩트 환경에만 보관한다.
> **승인 경계:** 이 보고서는 검수 결과 기록이며, `main` 병합, RP-3 코드 변경, 운영 DB/Auth/Storage 변경, 공식 Research 발행을 승인하지 않는다.

---

## 1. 기준 환경 및 원본 확인

- **기준 코드 SHA:** `main` `60239ba` (PR #52 [RP-5 운영 보안·도메인 실행 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) 및 PR #53 문서 동기화 반영 상태; 기능 기준선 Studio B++ PR #45, People PR #47, NAV-10 PR #43)
- **검증 대상 원본:** `reference/pre-foundation-report` 브랜치의 승인된 16페이지 최종 결과보고서 1부 (`reference/research/study-sangsaeng-plus-final-report.pdf`, 32페이지 제출 서식본은 동일 내용의 제출처 양식본으로 사용자 확인에 따라 대조 제외)
- **SHA-256 대조:** `62fd387ef8cb1f86005f5653ead51174dbb011204a083650d57615edc64e5388` (833,853 bytes) — 고정 기록과 **100% 일치 (PASS)**
- **격리 검수 환경:** 로컬 Python HTTP 서버 + 네트워크 차단(`context.route` 외부 요청 abort) + `tests/fixtures/supabase-mock.js` (실제 Supabase 호출 0건, published 쓰기 0건)

---

## 2. RP-1 원본 구조화 인벤토리 (17개 표 · 3개 그림 · 수식 · 참고자료)

비공개 RI 0.1 JSON 변환본 기준: 본문 **20,991자** (50,000자 제한 내, 요약 대체 없이 서론~결론·참고자료 전 영역 보존), 총 **26개 리치 컴포넌트** (`table` 17, `bars` 2, `metrics` 1, `formula` 4, `note` 2), `evidence` 8건(`needs_review`), `references` 13건, `issues` 7건.

### 2-1. 원문 표 17개 매핑 상태

| 원문 표 | 위치 | 규모(열×데이터행) | 적용 문법 | Studio 편집 round-trip | 비고 |
|---|---|---|---|---|---|
| 표 1 | p.3 | 3×8 | Markdown 표 | PASS | 활동 일정 |
| 표 2 | p.4 | 3×5 | Markdown 표 | PASS | 후보군 검토 |
| 표 3 | p.5 | 5×5 | Markdown 표 | PASS | 시장 민감도 결과 + 주석 보존 |
| 표 4 | p.6 | 5×5 | Markdown 표 | PASS | 시차 상관; 원문 주석 별표 표기 확인 항목(`issues`) 기록 |
| 표 5 | p.7 | 7×5 | Markdown 표 | PASS | 재무 노출 비교 + 주석 보존 |
| 표 6 | p.7 | 4×5 | Markdown 표 | PASS | 종합 판정 |
| 표 7 | p.7~8 | 3×7 | `:::table-column` | PASS | 2페이지 분할 표를 단일 표로 연결 |
| 표 8 | p.8 | 3×8 | `:::table-column` | PASS | 자본비용 구성 + 출처 보존 |
| 표 9 | p.9 | 5×4 | Markdown 표 | PASS | 베타 추정 비교 |
| 표 10 | p.10 | 7×5 | `:::table-column` | PASS | 예측 가정·현금흐름 + 주석 보존 |
| 표 11 | p.10 | 3×10 | `:::table-column` | PASS | 가치 브릿지 + 출처 보존 |
| 표 12 | p.11 | 4×3 | `:::table-column` | PASS | 민감도 행렬; 헤더 백슬래시(`\\`) 이스케이프 검증 완료 |
| 표 13 | p.11 | 3×4 | `:::table-column` | PASS | 시나리오 가정 |
| 표 14 | p.11 | 4×6 | `:::table-column` | PASS | 시나리오 비교 결과 |
| 표 15 | p.12 | 3×4 | `:::table-column` | PASS | 종합 영향 + 합산 금지 주석 보존 |
| 표 16 | p.13 | 2×4 | `:::table-column` | PASS | 연구 질문별 핵심 결론 |
| 표 17 | p.13 | 2×4 | Markdown 표 | PASS | 해석 범위(말할 수 있는 것 / 없는 것) |

- **판정:** 17/17 표 모두 현재 `main`의 `8열 · 60행` 제한 및 Studio B++ 편집기에서 **무손실 표현 및 100% 정확 round-trip 확인**.

### 2-2. 원문 그림 3개 매핑 상태 및 표현 격차

| 원문 그림 | 위치 | 현재 대응 방식 | 미지원 요소(격차) | 처리 원칙 |
|---|---|---|---|---|
| 그림 1 | p.5 | `:::bars` 가로 막대 + `detail`에 p값·유의성 명시 | 95% 신뢰구간 오차막대(원문 상·하한 수치 미표기), 비유의 항목 회색 구분 | 점추정치와 통계 유의성 텍스트 보존 + 원본 PDF 참조 병기 (**비유의 구분은 RP-3 범용 후보**) |
| 그림 2 | p.9 | 본문 텍스트 설명 + 원본 PDF `[그림 2]` 참조 | 원문 차트 내 6개 연도 수치 미표기 | 미표기 연도값 추정/임의 생성 금지 규칙 준수, 표기 수치·평균만 텍스트 보존 |
| 그림 3 | p.12 | `:::bars-vertical` 세로 막대 + 캡션/`detail` 기준가 병기 | 비교 기준선(점선 + 라벨) | 시나리오별 값 세로 막대 보존 + 기준선은 원본 PDF 참조 병기 (**비교 기준선은 RP-3 범용 후보**) |

---

## 3. RP-2 격리 Studio / Reader 자동 검증 증거

| 검증 항목 | 실행 방법 | 결과 | 비고 |
|---|---|---|---|
| 정적 계약·단위 테스트 | `npm test` (`main` `60239ba`) | **PASS** | 기존 전체 계약·단위·프리뷰 결정성 통과 |
| RI 0.1 스키마·보안 파싱 | `SFC_RESEARCH_IMPORTER.parse` (Node VM) | **PASS** | 에러 0건, 경고는 AI 검토 항목 안내만 표시 |
| 본문 리치 파서·무손실 round-trip | `SFC_RESEARCH_RICH.parse` + `SFC_RESEARCH_EDITOR.encode` | **PASS** | 26/26 컴포넌트 문자 단위 완전 일치 (표 12 `\\` 이스케이프 포함) |
| RP-2.1 임포트 → 신규 임시글 | Playwright 격리 `admin.html` (`supabase-mock.js`) | **PASS** | 검증 오류 0건, `#importReview` 정상 표시 |
| RP-2.2 실시간 분할 Reader 미리보기 | Playwright `#splitPreviewToggle` | **PASS** | 표 17, 막대 2(세로 1), 지표 1, 수식 4, 주의 2 정상 렌더 |
| RP-2.3 공용 Reader 미리보기 + 반응형 | Playwright `#previewButton` (360/390/768/1440px) | **PASS** | 표 17(좌측 강조 9), validation 경고 0, 가로 오버플로우 0 |
| RP-2.4 Studio B++ 요소 편집기 재적용 | Playwright `#openRichEditor` | **PASS** | 26개 컴포넌트 전체 목록 인식 + 재적용 시 본문 완전 일치 |
| RP-2.5 실제 본문 편집 + undo/redo | Playwright `[data-format]` + `#undoFormat`/`#redoFormat` | **PASS** | 서식 편집 후 undo/redo 시 20,991자 원문 완전 복원 |
| RP-2.6 임시저장 + 사이드바 재열기 | Playwright `#saveDraft` → `#newPost` → 목록 재선택 | **PASS** | 재열기 후 본문 길이·내용 완전 보존 |
| RP-2.7 새로고침 후 `sessionStorage` 복구 | Playwright 미저장 편집 → `reload()` → `#recoverWork` | **PASS** | 미저장 편집본 정상 복구, `published` 쓰기 0건, 콘솔 에러 0건 |
| 사용자 최종 육안·원문 대조 검수 | 비공개 로컬 JSON/HTML | **PENDING** | 사용자 직접 확인 후 PR #51 별도 병합 승인 |
| RP-5A/B/C 실환경 보안·H0/PERF0·도메인 | [RP5_SECURITY_AND_DOMAIN_RUNBOOK.md](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) | **NOT RUN** | 건별 별도 승인 게이트 |
| RP-6 공동저자·프로그램 권리 및 공식 발행 | L4~L6 게이트 | **NOT RUN** | 별도 확인 및 공개 승인 게이트 |

---

## 4. RP-3 표현 보완 판정 및 다음 단계

1. **RP-3 판정 (필수 차단 0건 / 범용 후보 2건 별도 PR 구현 가능):**
   - 현재 `main` Studio B++만으로도 17개 표·수식·주의사항·참고문헌·그림 1·3 핵심 값의 무손실 웹 탑재와 4폭 반응형 렌더링이 모두 통과한다.
   - 입증된 범용 표현 후보 2건(① `:::bars` / `:::bars-vertical` 비교 기준선, ② 비유의/참고 막대 muted 구분)은 기존 문법과 100% 하위 호환되는 **별도 기능 PR**로 분리 검토한다. (그림 1의 95% 신뢰구간 상·하한 및 그림 2의 미표기 연도는 원문 수치 미표기이므로 추정 금지 원칙 유지.)
2. **발행 전(L4/L6) 필수 확인 항목 (`issues` 7건 / `evidence` 8건 기반):**
   - 공동저자 3인 실명 공개 동의 및 프로그램 재게시 권리 확인
   - 표지 정확한 작성/제출일 확정 (현재 월 단위 표기)
   - 평가기준일 이후 공개 자료 사용 고지 및 원문 표 4 주석 별표 표기 확인
3. **다음 실행 순서:**
   - 본 PR #51(RP-1·RP-2 보고서) 사용자 확인 및 별도 병합 승인
   - 선택적 RP-3(비교 기준선 + muted 막대) 별도 코드 PR 검토 → **RP-4(비공개 사이트 통합 검수)** → **RP-5A/B/C(보안·H0/PERF0·선택적 도메인)** → **RP-6(v3.0 공식 탑재)**
