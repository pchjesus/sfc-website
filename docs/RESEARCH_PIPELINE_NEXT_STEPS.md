# SFC Research Pipeline — 실제 연구보고서 검수 및 표현 확장 (2026-12-19)

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 후속 기준 — 보안 자문·실자료 진행 최신화:** [RP-5 운영 보안·도메인 실행 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) 우선 적용. main `bb4a7ae` CI/Pages SUCCESS, Draft [#51](https://github.com/pchjesus/sfc-website/pull/51) `ee0a0cc` CI/preview SUCCESS, RP-1/2 자동 검수 보고 완료·최종 수용 대기(비공개 JSON/화면·원문 대조·저장 복구 확인 필요). 운영 DB 읽기 전용 예비 확인: CMS RLS 6/6, Auth/관리자/게시물/미디어 0, sfc-media public, photo_url 없음, 보안 advisor warning 이상 0. main 보호/Rulesets 없음. 자문상 공개 가입 활성은 독립 미확인. RP-5A(가입·MFA·초대/allowlist·main 보호·파일 정책), RP-5B(H0/PERF0), RP-5C(실 JWT/RLS/Storage/복구·독립 보안), 선택적 H1/H2-D(도메인)를 구분. 운영 설정 및 도메인 변경, 실제 발행·PR #51 병합은 이 문서 승인 범위 밖.

**2026-12-19 후속 승인 — 원본 참고자료 예외:** 사용자 공개 저장소 등록 승인에 따라 첫 번째 16페이지 최종 결과보고서 1부만 [GitHub 참고 원본 PDF](https://github.com/pchjesus/sfc-website/blob/a21cde97798466f6988f26ae63b88aa9eac0c01e/reference/research/study-sangsaeng-plus-final-report.pdf)에 보관한다. 브랜치 `reference/pre-foundation-report`, 경로 `reference/research/study-sangsaeng-plus-final-report.pdf`, 원본 Git blob `2a5014353093058eb1bc590e5430e3ef5769b1c2`, SHA-256 `62fd387ef8cb1f86005f5653ead51174dbb011204a083650d57615edc64e5388` (833,853 bytes). 이 파일은 공개 저장소에서 접근 가능하나 Pages 배포 브랜치 main에는 넣지 않는다. 기존 비공개 원본 금지 규칙의 **이 파일 한정 예외**이며, 다른 제출본·검수 JSON·개인정보·미승인 자료는 여전히 공개 금지. 공식 홈페이지 Research 발행, Supabase 등록, L0~L6 및 공동저자/프로그램 권리 확인은 별개이며 RP 구현 착수도 미승인. 다음 작업자는 위 고정 링크에서 원본을 얻어 해시를 확인할 수 있다.

**2026-12-19 후속 결정:** 실제 동일 연구의 두 PDF 판본을 비공개로 수령했다. 첫 콘텐츠는 SFC 창립 전 스터디상생플러스 선행 연구 사례이며 SFC 자체 연구 실적과 구별한다. [RP-1~RP-6 실행 명세](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md)가 향후 변환·검수·공개 순서의 정본이다. v3.0은 L0~L6를 충족한 선행 연구 공개 및 홈페이지 정식 출시로 정의한다. 실제 자체 연구는 학회 활동 이후 별도 발행한다. 이 문서는 계획 승인만 의미하며 RP-1~RP-6 착수·운영 변경·공개 권리/발행 승인은 아직 아니다.

## 현재 확인된 상태
- **Studio B++ 통합 [PR #45](https://github.com/pchjesus/sfc-website/pull/45) main 병합·QA·Pages 완료**: 본문 직접 편집·표/그래프, Excel/Sheets TSV/CSV 붙여넣기, undo, 분할 Reader 미리보기, 외부 AI RI 0.1 JSON import. 기존 NAV-10 보존. **UI 추가 개발 대기 아님**.
- 후속 표현 확장: 기존 Markdown 표·`:::bars`는 그대로, 선택적으로 `:::table-column` / `:::bars-vertical`로 표시 방식만 선택 가능. 공용 Reader 렌더러 사용, 본문이 유일한 데이터 원본.
- RI 0.1~0.3: **외부 AI PDF 분석 → JSON → Studio 형식·스키마 검사 → 인간 검수 → 신규 임시글** 경로 구현. Studio 안의 PDF 직접 AI 처리나 원문 수치 자동 일치 검증은 **아직 없음**.
- PDF의 실제 그래픽/폰트/배치를 원본 그대로 복제하는 기능이 아님. JSON에 명시된 표/막대의 데이터만 SFC 스타일로 재구성. 기타 도형, 이미지, 복잡한 차트는 수작업/후속 지원 필요.

## P0 — 형식과 표현 확장 (완료: Studio B++ PR #45)
- **표 강조**: `상단 행(기본)` vs `좌측 열`. 열 강조는 첫 열을 시각·시맨틱 행 제목(`th scope=row`)으로 표시. 내용 행/열 위치는 바꾸지 않음.
- **차트 방향**: `가로 막대(기본)` vs `세로 막대`. 부호·소수·원문 숫자 문자열·설명·단위/기간 유지; 0 기준선, 양수 위/음수 아래, 모바일 내부 스크롤.
- **본문 추가 문법**: `:::table-column\n| 항목 | 값 |\n| --- | --- |\n| A | 1 |\n:::end`; `:::bars-vertical 제목 · 단위\nA | -3.2 | 설명\n:::end`. 기존 문법은 변경하지 않음; 가져오기 JSON의 `schema_version=0.1`도 유지.
- **검증**: 단위/브라우저 360·390·768·1440px, 기본 스타일 보존, 편집→저장→재열기, 직접 Reader와 Studio 동형, 삭제/undo, 잘못된 마크업 원문 보존. 실제 문서는 포함하지 않음.

## P1 — 첫 실제 보고서 1건 사전 검수 (RP-1~RP-4, 별도 착수 승인 전 공개 금지)
1. 최종 PDF·작성자/팀·자료 기준일·원문 작성일·게시/재배포 동의 여부를 **비공개 환경**에서 확인. 가능하다면 원본 표와 계산용 시트도 별도 확보. 허가 전 GitHub 브랜치/PR/Actions artifacts로 업로드하지 않음.
2. Studio의 **문서로 글 작성** → 연구 유형별 프롬프트 복사. 외부 AI에 승인된 PDF를 제공하고 RI 0.1 JSON 출력. JSON을 Studio에 가져와 **신규 임시글로만 적용**.
3. 원문 대조표 작성: 연구 질문, 분석 방법·가정·한계, 저자 해석, 원문에 나타난 수치 각각의 **페이지·표 번호·기간·단위·소수점**. 불확실성/미확인 수치와 AI 제안은 `issues`로 분리.
4. 실제 자료의 표 17개·그림 3개를 원문 대조표로 추적하고 대표 표현을 Reader에서 정밀 검토: 전치/시각 강조 구분, 숫자 동일성, 컬럼/행 누락, 양음수, 반응형 360/390/768/1440px, 수식 및 원문 이미지 한계. 자동 재현 불가능한 차트는 그림 생성 없이 설명 또는 원문 PDF 참조.
5. Studio 작성자 UX 평가: 필요한 수동 수정 단계·소요 작업량(실제 측정한 경우에만 기재), 붙여넣기 실패/데이터 손실, 미리보기 수정/초안 복구, JSON 재생성 재입력 영향. 최초 1건의 성공을 모든 보고서로 일반화하지 않음.
6. 인용·라이선스/공개 허가, 원본 PDF 바이트·열람 여부, 미공개 정보, 운영 계정 권한 등 출시 게이트는 별개. **공식 발행은 소유자 별도 명시적 승인 후**.

### 수용 기준
- 숫자·단위·기간·표 구성에서 **출처 불일치 0건**(불일치/불명확은 수정 또는 검토 보류로 명확히 기록).
- 본문에 원문에 없는 주장·조작된 출처·임의의 그래프가 없음. 방법·한계·해석을 왜곡하거나 인과 추론 과장하지 않음.
- 검수 정보 `evidence/issues/references`는 현재 Studio 세션 검토/내보내기 용도이며 서버 영구 저장을 보장하지 않음. 따로 보관 필요.
- 검증된 자동 생성 원고도 공개 스위치를 건드리지 않고 편집 가능한 **임시글** 상태.
- 실제 자격 증명·Auth/RLS/Storage(파일 URL 수명 포함) 검증이 완료되지 않으면 출시로 주장하지 않음.

## P2 — 다른 연구 유형 및 운영성 검증
- 첫 사례 이후 별도 승인 시 두 번째 자료로 **기업 외 산업·거시·정성 또는 무수치 보고서** 한 건을 선택해 프롬프트의 범용성을 점검. 유형별 강제 KPI/도식 금지.
- 숫자/표가 많거나 50,000자 가까운 본문에서 입력 지연, 모바일 표 가로 스크롤, 이미지/차트 미지원 사례 기록. 성능 지표는 동일 기기·환경에서 재현해 기록.
- 원문 PDF로부터 실제 계산 재검증·evidence 영구 보존·정교한 원문 페이지 앵커는 후속 스코프. 우선순위는 실측 오류에 따라 조정.

## P3 — RI 0.4 직접 PDF 분석 (별도 승인)
- 외부 AI 분석 경로의 정확성과 운영 부담을 확인한 후 필요할 때만 제안. 인증된 백엔드/Edge Function, 서버 보관 API 비밀, private 파일 업로드·보존/삭제·접근 로그, 비용 한도·rate limit·취소/재시도, 처리 업체 약관 검토가 선행.
- UI는 처리 중/실패/재시도와 인간의 수치 검토를 필수 표시. 자동 공개 및 외부 전송을 기본 활성화하지 않음.
- API 비용/운영 DB/도메인 변경 또는 비공개 원본의 외부 전송은 이 문서 승인만으로 허용되지 않음.

## 분리 작업
- People 초상 이미지 표시·복사 억제는 [PR #47](https://github.com/pchjesus/sfc-website/pull/47)로 **main 배포 완료**; 원형 PR #46은 중복 대체·종료. **실제 사진 등록/삭제·DB `photo_url`·Storage 운영은 미구현/미승인**. 우클릭·드래그 차단은 원본 URL·스크린샷·직접 다운로드를 막는 보안/저작권 보호 조치가 아님. 실사진은 당사자 동의/허가 후 Supabase Storage에 보관(운영 기능 별도 승인).
- 운영 고정: **GitHub Pages 프런트엔드 + Supabase PostgreSQL/Auth/Storage 백엔드**. PDF는 승인 후 Supabase Storage, 메타는 DB. `www.sfc-research.co.kr`은 H2의 도메인 후보이며 구매/DNS/인증 설정 미실행. Cloudflare 이전 작업 없음. [출시 정본](RELEASE_BASELINE_2026-12-19.md).
