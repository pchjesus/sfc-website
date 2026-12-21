# SFC Website — Agent Working Guide

> **현재 운영 상태·버전·다음 작업:** 항상 [`docs/STATUS.md`](docs/STATUS.md) 한 곳만 확인한다.
> 다른 문서에 상태 문단을 중복 복사하지 않는다.

## 1. 실행 및 테스트 명령

- **정적·단위 전체 검사:** `npm test`
- **프리뷰 번들 재생성 (Studio/Reader 코드 변경 시):**
  - `npm run build:workspace`
  - `node scripts/build-research-reader-review.mjs`
- **Playwright 브라우저 회귀 검사:** `python3 tests/<check-name>.py` (예: `tests/nav-ux-browser-check.py`, `tests/research-review-browser-check.py`, `tests/v29-structured-studio-check.py`, `tests/browser-check.py`)
- **공개 권한 읽기 전용 감시:** `npm run guard:public`

## 2. 반드시 지킬 규칙 10가지

1. **공개 접근성 및 미학 보존:** 공개 홈페이지(7탭·Reader)는 로그인 없이 누구나 이용할 수 있어야 하며, Institutional Finance × Modern Editorial 톤·모바일 가독성·승인된 사진과 레이아웃을 유지한다.
2. **비밀정보·비공개 자료 금지:** 프런트엔드에는 공개 Supabase URL과 publishable key만 둔다. `service_role`, secret key, 비밀번호, JWT, 실제 이메일·개인정보, 비공개 검수 JSON, 작성된 지원서를 저장소·CI·Pages에 절대 올리지 않는다.
3. **서버 측 권한 강제:** 모든 비공개 데이터·쓰기 권한은 UI 숨김이 아니라 Supabase RLS와 `sfc_private.is_superadmin()`으로 강제한다. (개발자 0~1명 + 운영 관리자 1~3명, 일반 회원·공개 가입 없음)
4. **공개 버킷 경계:** `sfc-media`에는 공개 보고서·승인된 운영진 사진·**공통 빈 지원서 양식**만 허용하며, 개인정보가 담긴 지원서는 절대 올리지 않는다.
5. **운영 변경 사전 승인:** 운영 DB SQL 실행, RLS·Auth 설정 변경, 실계정 변경, 공식 발행, 도메인 변경은 사용자 명시 승인 없이 수행하지 않는다. `sql/sfc-integrated-2.0.sql`은 재실행 금지.
6. **CMS 데이터 무결성:** 미저장 편집의 묵시적 유실, 저장 충돌(영향 행 0건)의 성공 오인, 느린 응답의 최신 입력 덮어쓰기를 금지한다.
7. **하위 호환성 유지:** DB `kind='research'`, URL `#research` 별칭, RI 0.1 JSON 스키마, DEMO 콘텐츠와 실제 공개 연구의 구분을 유지한다.
8. **정직한 검증 보고:** 실행하지 않은 검사를 PASS로 기록하지 않는다. 로컬/모의 테스트, 실운영 검증, 소유자 면제(EXEMPT)를 명확히 구분한다.
9. **과잉 절차 금지:** 사용자 요청 없이 엔터프라이즈급 전체 `pg_dump`/격리 복원 리허설, 임시 계정 JWT 재시험 게이트, 다중 문서 동기화 PR을 자동으로 추가하지 않는다.
10. **단일 상태 문서 원칙:** 상태가 바뀌면 [`docs/STATUS.md`](docs/STATUS.md) 한 곳만 갱신한다. 과거 QA·감사 문서는 삭제하지 않고 이력으로 보존한다.

## 3. 완료 기준 (Definition of Done)

- `npm test` **PASS** (프리뷰 번들 `--check` 포함)
- 변경 영역 관련 Playwright 브라우저 검사 **PASS**
- PR GitHub Actions 4종(`qa`, `browser`, `Static and source contracts`, `Playwright browser regression (mock CMS)`) **PASS**
- `main` 병합 시 GitHub Pages 배포 **SUCCESS** 확인

## 4. 필요할 때만 여는 문서

- **현재 상태·우선순위:** [`docs/STATUS.md`](docs/STATUS.md)
- **전체 문서 지도:** [`docs/DOCUMENTATION_INDEX.md`](docs/DOCUMENTATION_INDEX.md)
- **Studio 운영 가이드:** [`docs/STUDIO_OPERATOR_GUIDE.md`](docs/STUDIO_OPERATOR_GUIDE.md)
- **장기 로드맵(v3.1~3.4):** [`docs/V3_ROADMAP.md`](docs/V3_ROADMAP.md)
- **QA 기준 및 이력:** [`docs/CODEX_QA.md`](docs/CODEX_QA.md)
