# SFC — 출시 준비 선별 통합 및 다음 작업 (2026-12-19)

아래는 기존 자문 반영 기록이다. Boyacto 후속 작업은 새 제안 수신까지 보류한다. [현재 우선순위](V3_ROADMAP.md#next-scope)를 따른다.

사용자 승인: boyacto 변경 선별·보완·합성 회귀·main/Pages 배포. 실제 운영 설정/DB migration/실사진·보고서 발행/도메인 구입·연결은 별도.

## 기준과 출처
- 최신 main `ae2db0ee2081bbe953932c2801244bc5a5c9c8bc` (#51/#54 병합, main CI/Pages SUCCESS). [boyacto 후보](https://github.com/pchjesus/sfc-website/compare/f0149c0...385b440) `385b440b7d85b8005c370660f53d32426184f846`, 기준 f0149c0, 3커밋/21파일, 최신 main과 갈라짐. 기존 PR #54 소스와 RP-3 계약 보존, 브랜치 전체 병합 대신 필요한 기능 이식.
- 원본 후보의 4/5 공개 smoke 기록(가입 enabled) 및 구 RI 검수는 과거 보고. 실제 데이터 0건 결과는 권한 차단 증거가 아님. #51/54 실자료 검수 보고와 독립 원문 대조·사용자 수용은 구분한다.
- 이 문서는 사전 정의와 구현 범위이며 최종 SHA의 CI/Pages 결과는 Actions에서 확인한다.

## 1. People 사진 — 공개 승인 파일 전용
- 사진 선택은 로컬 미리보기, 인물 공개 여부 true 및 별도 사진 공개 동의 확인 후에만 공개 버킷으로 업로드. 비공개 인물은 사진 빼기 후 저장. 사진 업로드 전에 `photo_url` 스키마 probe, 부재 시 업로드 거부. 사진 없이 기존 스키마 사용 가능.
- JPG/PNG/WebP, 20MiB 이하, 브라우저 긴 변 최대 800px, canvas WebP/JPEG 재인코딩으로 원본 EXIF/파일명 미전송. `sfc-media/people/<uuid>.<ext>`만 업로드. 캐시 요청 60초(실제 CDN/브라우저 잔존·다운로드 사본 회수 보장 불가).
- 기존 People 테이블에 updated_at/version이 없으므로 편집 시 읽은 기존 필드 + photo_url(있을 때) 조건으로 비교 후 변경, select id 응답으로 실제 행 확인. 0행이면 충돌, 기존 파일 삭제 금지. 새 UUID 파일이 확인된 0행 update로 고아가 되면 참조 확인 뒤 정리. 응답 유실/세션 전환/불확실 결과는 자동 삭제하지 않는다. 같은 폼에서 즉시 재저장을 차단하고 목록 재조회 후 기존 인물 또는 새 인물을 명시적으로 선택하게 한다.
- 변경/삭제가 확인된 뒤 이전 URL을 조회해 여전히 참조되는 파일은 보존. 허용된 project/people 경로만 삭제; 삭제 응답 확인 및 실패 표시. 신규 업로드 시도 및 철회 파일 경로를 localStorage의 경로별 키에 기록(탭 간 서로 다른 경로 덮어쓰기 방지); 관리자 People 화면에서 검토할 경로를 표시. 저장소 대시보드에서 참조·실제 삭제 상태 확인 후에만 기록 지우기. 버튼은 기록만 지우며 파일 삭제 아님. 브라우저별 기록은 서버 트랜잭션/공유 감사 로그가 아니다. 다중 장치/외부 DB 쓰기·캐시/고아·복구 및 실제 권한은 RP-5C에서 검증; 외부/이전 경로 수동 확인. 사진 업로드·DB 저장이 원자적이지 않으므로 공개 파일 자체에 대한 명시 동의가 필요.
- `sql/sfc-people-photo-candidate.sql` 미적용. 실제 공개 파일 접근, 권리, RLS/Storage 정책·철회 및 관리 책임 검증 별도. UI 제한은 서버 정책이 아니며 service_role 노출 금지.

## 2. Studio 데이터 보존
- TSV 단독 따옴표(ditto mark) 유지, 다중 행 병합 방지, 모호한 비정형 따옴표 입력 거부. 단순 인용문자 유지, 스프레드시트 escaped quote/기존 CSV 처리는 보존. multiline cell은 기존 붙여넣기 정책으로 거부.
- 연도/숫자로 이어지는 날짜가 서식 변경 때 잘리지 않도록 번호 목록 접두어 제한; undo 후 table layout/bars orientation 및 RP-3 reference 입력 복원. 명시 기준선 `::ref | 숫자 | 설명 | reference`, muted, 하위 호환 유지.
- 기존 모의 프리뷰 재생성 및 캐시 토큰 갱신. 합성 테스트만 사용.

## 3. 운영 도구
- `npm run guard:public`: GET-only, 공개 key, timeout, 결과 상태만 출력. 응답 확인/가입/익명 로그인/관리자/수정이력/미공개·미래예약·삭제 글 8개 검사. 0건은 INCONCLUSIVE_EMPTY, 확인 불가 필드는 UNVERIFIED, 명확한 데이터 누출/활성 가입 FAIL, 인증/네트워크 오류 ERROR. exit code 0도 권한 PASS 증거 아님. `.github/workflows/live-public-guard.yml` 월/목 UTC 00:23 + 수동 실행. 운영 접근 모니터링만; 무료 플랜 일시정지 방지 보장 없음. 장기간 비활성/실행 실패는 담당자 확인. 실제 가입 차단 상태는 대시보드에서 확인 및 별도 승인.
- `npm run site-url -- --check`는 root canonical/og/url JSON-LD/robots/sitemap/SEO base 여섯 곳 일치 검사. `npm run site-url -- https://example.invalid/`는 코드만 변경하는 예시(실제 도메인 확정 및 승인 후). https/포트·계정·query/hash 제약, 기존 값 일치 검사, 다중 sitemap loc이면 중단; 향후 실제 SEO 확장 시 도구 확장. DNS/TLS/Auth redirect/Pages 설정 자동 변경 안 함. 도메인은 [RP-5 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) D0~D7(TXT → Custom domain → DNS → HTTPS → 코드/Auth → 회귀 → 검색) 순서. 도메인 미확정으로 Pages 출시 차단하지 않음.

## 4. 검수 및 잔여
- npm test, 기존 15 browser scripts + 신규 People upload mock, synthetic guard classification, URL 임시 디렉터리 전환/복구, 4폭 및 생성 프리뷰 일치. 테스트는 실제 정책 검증 아님.
- RP-4: Antigravity 실제 비공개 RI JSON/HTML·원문 전수 대조, 사용자 화면 수용. 최신 배포 코드 적용 검증.
- RP-5A: 신규 가입/익명 가입 설정, 최초 승인 관리자, MFA/권한/복구, GitHub 보호, 사진 컬럼 및 공개 파일 정책. RP-5B H0/PERF0, RP-5C 실제 JWT/Storage·사진 철회/고아 파일 복구·독립 검토. L4 권리 및 L6 별도 승인 후 공식 발행. 기존 [RP-3/4 인수인계](RP3_RP4_REVIEW_HANDOFF.md)와 [RP-5 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md)를 사용한다.
