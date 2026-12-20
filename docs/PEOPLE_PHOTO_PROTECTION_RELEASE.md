# People 프로필·이미지 보호 (2026-12-19)

**2026-12-21 v3.0.1 운영 기준:** #55 사진 업로드/철회 UI·충돌 및 파일 확인 기록 구현 완료. 직전 실운영 조회 People 0, photo_url 미적용. 동의 받은 실제 프로필 및 사진 컬럼 migration·Storage 시험 별도 승인, v3.3 또는 필요 시 앞당김. 복사 억제는 DRM 아님, 비공개 전환은 URL 철회 아님. [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) · [최신 기준](CURRENT_BASELINE.md). 기능 기준 main `7dcf56d` CI/Pages SUCCESS. 아래 이전 날짜의 상태·계획·검증 증거는 당시 이력이며 현황은 이 항목이 우선한다.

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 후속 출시 준비 통합:** [Boyacto 선별 통합·검수 기준](LAUNCH_READINESS_INTEGRATION_2026-12-19.md) 우선. 최신 RP-3 main `ae2db0e` 기반으로 People 공개 사진 등록/철회 UX·저장 충돌·파일 확인 기록, Studio TSV/서식/undo, 읽기 전용 공개 권한 감시 및 도메인 URL 일치 도구를 통합한다. 코드 후보와 CI/병합/배포 상태는 live HEAD에서 확인. 실제 photo_url migration/사진 공개, Auth 가입 차단·최초 관리자/MFA, DB/Storage 실권한 및 DNS 변경은 미실행·개별 승인. RP-4 원문/JSON/사용자 시안 수용 및 RP-5A/B/C·L0~L6 유지. 원본 PDF 한정 예외 외 실제 검수 자료 공개 금지.

**2026-12-19 후속 읽기 전용 확인:** 운영 cms_people의 photo_url 컬럼 없음, 인물 및 sfc-media 파일 0건. Public 버킷에 올린 사진의 직접 URL은 게시물 표시를 꺼도 자동 철회되지 않는다. [RP-5A/C](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) 파일 정책·실제 권한 시험과 초상권 동의 후 별도 승인으로 업로드/마이그레이션. #47은 표시/복사 억제 UI만 완료이며 실제 사진 공개·DRM은 아님.

## 범위와 실제 의미
- **2026-12-19 배포 완료:** Antigravity의 원형 [PR #46](https://github.com/pchjesus/sfc-website/pull/46) (`015bd77`)을 최신 Studio B++ 운영 코드에 맞춰 [후속 PR #47](https://github.com/pchjesus/sfc-website/pull/47)로 수정·main 병합·QA·Pages 배포. 원형 #46은 중복 병합 없이 종료. 실사진 SQL/Storage 데이터/업로드 UI는 **미활성**.
- 공개 People 카드: 사진이 없으면 기존 깔끔한 **텍스트 프로필**. 소개는 본문 문단, `- ` / `* ` / `• `로 시작하는 줄은 읽기 쉬운 별도 **약력 목록**으로 렌더링.
- 선택적 사진이 있는 경우 `img` lazy/async, 대체 텍스트, CSS 드래그/선택 억제, 투명 이미지 위 레이어, 이미지 영역 한정 우클릭/드래그/복사·선택 이벤트 차단.
- **복제 방지 또는 DRM이 아니다.** 개발자 도구/원본 URL/네트워크/브라우저 저장/스크린샷과 이미 수집한 콘텐츠를 막지 못한다. 초상권·저작권·적법한 공개 동의가 선행돼야 한다.
- 사진 로드 실패 시 사진 영역만 제거하고 약력/텍스트 카드를 보존. 약력은 브라우저 자체의 선택·복사를 차단하지 않는다.

## 공개 이미지 소스 정책
- 허용: 같은 사이트의 상대경로 `assets/people/...` 안의 JPG/JPEG/PNG/WebP/AVIF 이미지; 또는 **현재 구성된 SFC Supabase 프로젝트**의 HTTPS 공개 Storage `/storage/v1/object/public/sfc-media/people/...` 아래 같은 확장자의 이미지.
- 거부: HTTP, 인증 정보가 포함된 URL, 외부 이미지 호스트, 다른/비공개 버킷 경로, URL 쿼리/해시, `.. ` 탐색, SVG/데이터/자바스크립트 URL, 인코딩 등 파서가 확인 불가능한 경로.
- URL 검증은 UI의 요청 출처 제한일 뿐 보안을 인증하거나 실제 공개 동의 여부를 증명하지 못한다. 해당 이미지 디렉터리에 실제 공개 권한이 있는지 운영 DB/Storage에서 별도 검증 필요.
- 이미지 다운로드 억제를 넘어 파일 재배포 방지 정책이 필요하면 다운로드 접근 권한을 서버에서 실제로 제한해야 한다. 공개 사이트에 표시하는 공개 이미지는 기술적으로 수집 가능하다.

## DB 호환성·운영 게이트
- 공개 조회 `cms_people`에 `photo_url`을 선택적으로 포함. 이 컬럼이 **정확히 없다는 오류**(`42703` / `PGRST204` + `photo_url`)라면 레거시 7개 필드만 재조회해 공개 프로필을 정상 표시.
- 컬럼 부재 판단은 탭 이동/자동 갱신 중 반복 실패를 막기 위해 페이지 세션 동안 캐시. 새로고침하면 재확인. 다른 권한/RLS/네트워크 오류를 컬럼 부재로 둔갑시키지 않음.
- 후보 SQL `sql/sfc-people-photo-candidate.sql`은 **소스에만 포함되며 미적용**. 현 시점에는 Studio 사진 업로드/입력 UI도 아직 활성화하지 않음. 따라서 배포로 실제 사진이 게시되거나 운영 DB가 변경되는 것은 아님.
- 운영 사진을 활성화할 때: 실제 당사자 공개 동의 → 이미지 저작권/리사이즈/EXIF 제거 → Storage 공개 경로/RLS 검증 → SQL 컬럼/권한 승인 → Studio 입력/수정 UX + 삭제/숨김/철회 절차 검증 → 모의·실환경 QA → 실제 게시에 대한 별도 승인.
- 생성된 실명·사진·약력 예시를 공식 인물로 오인시키지 않는다. 자동 테스트는 전부 가상 데이터.

## 검증
- `npm test` 및 모든 기존 People·Recruitment·Studio B++·Reader·NAV 브라우저 회귀 유지.
- `tests/people-photo-protection-check.py` 신규: 공개 필드 선택·컬럼 부재 fallback·진짜 조회 오류와 구별·안전/위험 URL·이미지 오동작·기본 우클릭 억제·약력 텍스트 복사 허용·사진 없음/깨짐·360/390/768/1440px·쓰기가 없음을 확인.
- 모의 테스트는 **실제 운영 Supabase Auth/JWT/RLS/Storage 보호나 실제 사진 동의·공개 여부를 검증하지 않는다**. CI/Pages 성공과 별개 게이트.
- 2026-12-19 승인·완료 범위는 **PR #47 프런트엔드 구현과 배포**다. 이후 사진은 **Supabase Storage**에 승인된 원본을 보관하고 PostgreSQL의 `photo_url`과 연결하는 별도 업무. 운영 사진 업로드/DB 마이그레이션/실제 개인 정보 공개 권한은 이 승인에 포함되지 않는다. [현재 릴리스 기준](RELEASE_BASELINE_2026-12-19.md).
