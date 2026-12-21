# SFC Website — 현재 운영 상태 (Single Source of Truth)

> **문서 운영 원칙:** 현재 운영 상태·완료 이력·다음 우선순위는 **이 파일(`docs/STATUS.md`) 한 곳에만** 갱신한다. 다른 문서에 상태 문단을 중복 복사하지 않는다.

## 1. 운영 기준선

- **저장소:** `pchjesus/sfc-website` (GitHub Pages + Supabase, Cloudflare 이전 계획 없음)
- **운영 홈페이지:** https://pchjesus.github.io/sfc-website/
- **운영 Studio:** https://pchjesus.github.io/sfc-website/admin.html
- **확인된 운영 배포:** **v3.0.6** · 기능 기준 main `6e4a5d4` (Release 표기 수정) · [Pages](https://github.com/pchjesus/sfc-website/actions/runs/50840358712) 성공, [해당 CI](https://github.com/pchjesus/sfc-website/actions/runs/50840361192) 확인 시 진행 중. #83의 [PR CI](https://github.com/pchjesus/sfc-website/actions/runs/50835399096) / [Preview QA](https://github.com/pchjesus/sfc-website/actions/runs/50835398777) 및 [기능 배포](https://github.com/pchjesus/sfc-website/actions/runs/50837733809)는 성공.
- **권한 구조:** 개발자 1명(`public.cms_developers`) + 운영 관리자 1명(`public.cms_admins`, 최대 3명 정원) · 교집합 0 · 공개 가입 차단

## 2. 완료된 주요 마일스톤

| 구분 | 내용 | 상태 |
| --- | --- | --- |
| **v3.0 정식 출시** | 첫 창립 전 선행 연구 1건 및 PDF 공식 발행, PERF1 반응형 이미지 적용 | 완료 (`#58~#66`) |
| **v3.0.1~v3.0.3 운영 UX** | Reader 타이포그래피·부제 분리, 임시 세션 자동 로그아웃, 용량 모니터 원형 게이지, Studio 가이드·운영 탭 개편 | 완료 (`#67~#71`) |
| **#72 운영 DB 용량 RPC** | `public.sfc_db_usage_bytes()` 운영 설치, 실운영 JWT strict 8/8 PASS, Studio 두 게이지 정상 확인 | 완료 (`#72`) |
| **D4 역할 분리 활성화** | `sql/sfc-developer-access.sql` 운영 적용 및 소유자 개발자 이전, 실제 2계정(소유자·운영진) Studio 정상 확인 *(과잉 `pg_dump`/임시 JWT 재시험은 소유자 결정으로 면제 — 테스트 PASS로 표기하지 않음)* | 완료 (`#73`, `#76`, `#80`) |
| **v3.0.4 라벨 통일·안정화** | 공개 `Research` → `연구 기록(ARCHIVE)` 및 `#archive` 별칭, 초기 DEMO 번쩍임 제거, `소식(Updates)`·Studio `연구 기록` 통일, `research-rich.js` 캐시 버스터(`3.5-rp4h4`) 및 `plainText?.()` 방어 호출 | 완료 (`#74`, `#75`, `#79`) |
| **v3.0.5** | 검수 체크 유지, 새로고침 경고, 분실 검수 파일 수동 재검수, AGENTS.md 압축 및 STATUS 단일화 | 완료 (`#81`, `#82`) |
| **v3.0.6** | 검수 이탈 경고·권리 재확인·파일 안내, 매일 읽기 전용 공개 상태 점검 | 병합·Pages 배포 완료 (`#83`) |
| **v3.0.6 Release 표기 보완** | Studio 진단 시 이 문서의 운영 버전·기능 기준 커밋을 캐시 없이 조회하고 진단 JSON과 일치시킴. 미리보기는 MOCK ONLY, 조회 실패 시 확인 불가로 표시. 현재 페이지의 정확한 배포 SHA는 자동 검증하지 않음. | Pages 배포 완료 (`6e4a5d4`); 실제 로그인 화면 미확인 |

## 3. 다음 우선순위 (실운영 중심)

1. **실사용 버그 수정 & 피드백 반영:** 학회장·운영진 실사용 피드백 우선 처리. `Live public guard`는 매일 09:23 KST(00:23 UTC) 실행하도록 설정 및 활성 상태 확인. [기존 12/21 실행](https://github.com/pchjesus/sfc-website/actions/runs/50738562751) 성공; 새 주기 첫 실행 및 수동 실행은 미확인. 읽기 전용이며 중지 방지는 보장되지 않는다. 공개 저장소 60일 무활동 시 예약 워크플로 비활성화 가능; 장기 휴지기에는 Actions 실행 이력 확인.
2. **실제 학회 콘텐츠 반영 (자료 및 공개 승인 후):**
   - `People`: 실제 운영진 소개·약력 (사진 공개 시 `sql/sfc-people-photo-candidate.sql` 별도 적용)
   - `Activities`: 실제 연간 커리큘럼
   - `Recruitment`: 모집 안내 및 **네이버 폼 URL 연결** (자체 온라인 지원 시스템은 현재 보류)
3. **Boyacto 신규 개선안:** 새 제안 수신 시 선별 반영

## 4. 후속 백로그 (필요 시 별도 승인 후 진행)

- **v3.1 Research Library:** 보고서 5~10편 이상 누적 시 산업·기업 필터 고도화 및 관련 보고서 연결
- **v3.2 Editorial Operations:** 다중 운영진 협업·검수 편의 보강
- **v3.3 Society Identity:** 실제 운영진·교육과정·모집 자료 확보 시 앞당겨 반영.
- **v3.4 Public Reach:** SEO·공유 주소·접근성; 자체 도메인 확정 시 `scripts/site-url.mjs` 적용 및 검색엔진 등록.
- **RI / H:** 실제 보고서 기반 Importer 개선, 운영 인수인계 H0~H4 유지. 전체 장기 범위는 [V3_ROADMAP.md](V3_ROADMAP.md) 참조.
- **운영 보안·성능 보강:** GitHub/Supabase MFA, `main` 브랜치 보호, 정기 백업 체계, PERF2/3

## 5. 운영 작업 원칙

- 소유자 명시 요청 없이 엔터프라이즈급 전체 `pg_dump`/격리 복원 리허설, 임시 계정 JWT 재시험 게이트, 다중 문서 동기화 PR을 자동으로 추가하지 않는다.
- 릴리스 변경 시 배포 확인 후 이 문서의 `확인된 운영 배포` 행을 갱신한다. Studio가 읽는 `**vX.Y.Z** · 기능 기준 main` 및 백틱으로 감싼 7~40자리 커밋 SHA 형식은 유지한다. 문서만 변경한 커밋은 기능 기준선을 바꾸지 않는다.
- 과거 감사·QA 기록은 `docs/`에 이력으로 보존하며, 최신 현황 판단은 이 문서(`docs/STATUS.md`)와 live `main` 코드·CI를 기준으로 한다.
