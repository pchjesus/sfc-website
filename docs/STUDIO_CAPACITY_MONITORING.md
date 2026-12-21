# SFC Studio — 용량 운영 권고 및 사용량 계기판 설계

**2026-12-21 운영 RPC 완료 (#72):** 병합 전 main `15b18f7`(#74 및 후속 공개 Research 수정 포함). 검증 SQL blob `1616988528a2d05429940b174bca8a0b08ff0190` 운영 설치, 실제 JWT strict 8/8 PASS(실패·부분·미실행 0), 동일 미만료 JWT 권한 회수 및 로그아웃 전후 거부, 실제 자연 만료, private schema 차단, RPC/직접 SQL `27,908,817 bytes` 일치(3/3 DB). 임시 계정·세션·refresh token 0, 기존 관리자 및 Auth 각 1명, 기존 RLS/ACL/DEFAULT PRIVILEGES 보존, 신규 Advisor 경고 0(기존 유출 비밀번호 보호 WARN 1). 소유자 Studio 두 게이지 정상 확인 및 전용 Secret key 폐기·Codex HTTP 시크릿 제거 보고 완료. 공식 Dashboard Usage 수치는 별도 미확인. D4 미적용, #73 별도 검증·승인; 기타 RP-5C·MFA/복구·격리 복원·v3.1~3.4/PERF2·3/H0~H4 유지. 아래 과거 미적용/미검증 상태는 당시 이력이다. [운영 완료 기록](RPC_PRODUCTION_VALIDATION_2026-12-21.md).

**2026-12-21 적용 상태:** #68 main `7dcf56df48ca3857fbf4100cb65402bdb59c348e` 및 Pages SUCCESS. 공개 7탭/Reader 진행선과 Studio 용량 안내 배포 완료. 최종 후보 전체 CI/Preview SUCCESS. 당시 운영본의 계기판은 미구현이었고 운영 RPC는 미적용; 직전 읽기 전용 관측은 DB 클러스터 27.87 MB, 프로젝트 파일 0.833853 MB. 공식 청구기간/조직 사용량과 다르며 현재값 보장 아님. [출시 기록](V3_LAUNCH_RECORD_2026-12-20.md).

## 1. 현재 운영 권고

**배포 기준** · v3.0.1 #66~68, main `7dcf56d` 및 Pages 성공. 공개 진행선과 Studio 안내가 배포됐다. #70의 수동 계기판 구현·합성 검증은 4절에 기록하며 실제 운영 반영은 최신 main/Pages 상태로 확인한다. [출시 기록](V3_LAUNCH_RECORD_2026-12-20.md)의 당시 관측치는 현재 사용량을 보장하지 않는다. 위 초안과 #69의 미구현 표기는 각 기준일의 운영본에 해당한다.

- Free 표준 DB 500 MB/프로젝트, 파일 Storage 1 GB(조직 사용량) 별도. Free 디스크 2 GB 및 95% read-only 안전장치는 DB 500 MB 한도와 별개. 조직 Fair Use 및 청구기간 평균·대시보드 측정 지연을 고려한다. 공식 문서: https://supabase.com/docs/guides/platform/database-size , https://supabase.com/docs/guides/platform/billing-on-supabase , https://supabase.com/docs/guides/platform/manage-your-usage/storage-size .
- 학기 말/분기 점검, 70% 확인, 80% 경고 배너, 85% 정리 계획 및 보호된 백업, 95% 즉시 담당자 점검. 내부 임의 임계치이며 서비스의 실제 한도/제한 시점·요금 예측 아님. 연령만으로 공식 연구 자동 삭제 금지. 초안 6개월은 수동 검토 예시이며 계기판은 휴지통 30일 이상을 검토 후보로 표시한다(유지 필요·법적/학술적 보존 정책 확인); 불필요한 수정 이력은 책임자 검토; 중복/미참조 PDF·사진은 참조·동의·공개 철회 확인. 운영 데이터 임의 삭제 없음.
- 정리 전 JSON 백업·원본 파일 별도 보관·비공개 검수 파일·복원 가능성 확인. 기존 JSON export 20MiB/테이블 10k 행 제한, 실제 복원 아님. 공간 증가 시 H3 백업 확장 선행. 삭제 후 dead tuples와 인덱스 등으로 물리 DB 크기는 즉시 감소하지 않을 수 있음; 자동 vacuum FULL 금지. 파일은 Storage API/관리 UI에서 제거, storage.objects 메타데이터 직접 삭제 금지. 비공개/soft delete는 파일 URL 철회 아님.

## 2. 관리자 전용 계기판의 초기 설계 (구현과 운영 조건은 4절 우선)

- Accounts → Data / Capacity에 DB 및 파일 Storage 2개의 작은 원형 사용량 게이지. 표시: 사용량/기준 한도, %/남은 공간, 측정 시각, 출처(라이브 SQL snapshot vs 공식 조직/기간 지표), 70/85/95% 문자 상태 및 권고. 공식 한도 단위와 실제 프로젝트/조직 플랜 확인; DB 클러스터 전체와 현재 DB만의 값 혼동 금지. 미지원/권한/오류/미측정은 '확인 불가'와 공식 Dashboard 링크, 0%로 표시 금지. 100% 초과 값은 수치 그대로, 링은 100% 제한. 시각 외 텍스트 및 색 외 상태, mobile 360px, reduced motion.
- 구현 후보: 비밀 키 없는 현재 Supabase client + 좁은 read-only RPC(정확히 1회 조회, 수동 새로고침; 페이지 진입 자동 폴링 없음). Supabase 공식 Database Reports와 같은 `sum(pg_database_size(datname))` 집계, CMS 테이블별 `pg_total_relation_size`는 진단용 별도 값(합산 중복 방지). Storage 객체 metadata size 총합은 프로젝트 snapshot, 누락/오류 별도; 공식 조직/기간 사용량과 구분. DB 500MB와 Storage 1GB의 공식 단위/요금제 확인 전 잠정 기준임을 표시. 필요 시 실제 Dashboard 기반 수동 조회 안내.
- 권한: 먼저 invoker 방식으로 권한·집계 가능 범위를 시험. 전체 클러스터/모든 객체 집계에 권한 상승이 필요한 경우 비공개 schema의 최소 SECURITY DEFINER 함수 + 공개 SECURITY INVOKER 좁은 wrapper 후보, 고정 search_path 및 fully qualified 참조, auth.uid()와 기존 DB 관리자 allowlist 검사, PUBLIC/anon 실행권 제거 및 필요한 authenticated grant만, 일반 인증 계정은 함수 내부에서 거부. 별도 보안 리뷰·승인 후 migration; 조회는 aggregate 수치만, 파일명/본문/계정정보/토큰 반환 금지. 서비스 역할 키/Management API PAT를 Pages에 넣거나 공식 Dashboard scraping 금지.
- 실제 관리자/비관리자/익명 JWT로 허용/거부 및 로그아웃 후 늦은 응답 폐기 검증. RPC 미적용/timeout/오류/한도 변경/수치 초과·0/일부 missing/복구 흐름. 4폭 mock 및 실제 대시보드 비교, RPC 빈도·RLS/권한/계정 회수 검증, advisor. 운영 적용은 RP-5C 잔여 검증 이후 별도 사용자 승인. 자동 삭제·정기 실행·운영 정책 변경 없음.

## 3. 스크롤 공통 UX

기존 주황 2px 헤더 하단 선 유지. 공개 7탭 및 공용 Reader에서 실제 document scroll position / scrollable range를 사용한다. 스크롤 여유 1px 이하는 숨김, 0~100% clamp, 탭 전환/복원/리사이즈/비동기 본문 높이 변경에 갱신. rAF 병합 및 ResizeObserver 사용. 모바일 메뉴, Hero 진행바, 일정 단계 표시 및 Reader 레이아웃 변경 없음. 합성 4폭 회귀로 각 경로 상/중/하단·높이 변경 검사.

## 4. v3.0.2 운영 편의성 패치 구현 현황 (PR #70)

- **분류:** v3.0.2 운영 편의성 패치 (v3.1 Research Library 및 v3.2~3.4 로드맵 유지).
- **프런트엔드 구현 (`js/cms-usage.js`, `js/cms-studio.js`, `admin.html`, `css/cms.css`):** 완료 — 로그인·탭 진입 시 자동 대량 조회 없음(수동 `[용량 조회 · 새로고침]` 우선), Storage 페이지네이션(`limit: 100`, `offset`, `sortBy`) + 완전/부분/오류 상태 구분, DB RPC 미적용 시 `—`/`미측정` 표시(콘텐츠 직렬화 용량은 보조 참고로만 표시하며 500 MB 사용률·경고 배너에 미사용), 10진 SI 단위(500 MB / 1 GB), 수정 이력(`cms_post_revisions.snapshot`)·본문 URL·프로젝트 origin 검증 포함 5단계 파일 참조 분류, 부분 집계 시 미참조 파일 정리 권고 차단.
- 두 게이지에 저장 대상을 상시 안내한다. Storage는 보고서 PDF·표지 이미지·운영진 사진 등 업로드 파일, DB는 게시글 제목·본문·수정 이력·운영진 정보·사이트 설정 등을 저장한다.
- 단위는 10진 GB와 MB다. 70% 확인, 80% 배너, 85% 정리 계획, 95% 긴급 점검은 원시 바이트 비율로 판단한다. 100% 초과 수치는 유지하고 원호만 제한한다. 부분 집계는 70%부터 확인된 최소 비율을 버림으로 표시하며 남은 공간을 계산하지 않는다.
- 수동 조회마다 이전 결과와 권고를 비운다. 요청별 15초, 전체 45초로 제한한다. PostgREST는 지원 시 취소하고 취소할 수 없는 요청의 늦은 결과는 무시한다. 로그인이나 탭 진입 시 계기판 조회를 하지 않는다.
- Storage는 이름순 100개씩, 루트 포함 20폴더, 하위 4단계, 2,000파일, 50요청까지 읽는다. 마지막 페이지가 가득 차면 끝을 증명할 다음 응답이 필요하다. 중복·누락·오류·상한으로 남은 범위가 불명확하면 부분 집계 또는 확인 불가로 표시한다.
- 현재 글의 본문·표지·첨부, 수정 이력 전체 snapshot, 운영진 사진, 사이트 및 모집 설정 JSON을 읽는다. 교육과정에는 파일 전용 필드가 없다. 프로젝트 origin과 sfc-media 공개·서명·이미지 경로만 인식한다. JSON은 재귀 없이 전체 10만 노드·1,200만 자, 개별 문자열 200만 자까지 탐색한다. 한도 초과나 origin 미확인은 미참조 권고를 막는다.
- 관리자 또는 기존 개발자 권한을 시작과 끝에 본인 행으로 재확인한다. 참조 테이블별 id 또는 key 순으로 500행씩 최대 2,000행, 매 페이지 정확한 가시 행 수와 중복·누락을 검사한다. 권한 확인 실패 시 결과를 폐기한다. 사진 열 부재 오류에서만 구버전 조회를 허용한다. RLS가 숨긴 행, 별도 요청 사이 같은 수의 교체, 외부 직접 링크까지 증명할 수 없다. 원자적 스냅샷이 아니며 정책 변경 시 전체 가시성을 재검증해야 한다.
- 현재 참조, 이력 보존, 휴지통 참조, 확인된 참조 없음, 참조 불명 순으로 구분한다. 미참조 권고는 양쪽 조사가 모두 끝난 경우에만 표시한다. 공개 연구는 발행 24개월 이상 또는 PDF 10 MB 이상일 때만 압축·아카이브를 검토한다. 공유 파일 크기는 반복 합산하지 않는다. 공식 원본과 웹 본문은 기본 보존한다. 외부 링크·권리·별도 백업·복원을 담당자가 확인한다. 자동 정리나 회수량 보장은 없다.

### SQL 및 미승인 운영 항목

[후보 SQL](../sql/sfc-usage-rpc-candidate.sql)은 기존 `authenticated`의 비공개 스키마 USAGE 및 `is_superadmin()` 실행 권한을 전제로 하며 누락 시 설치를 중단한다. 공개 INVOKER와 비공개 DEFINER 모두 사용자와 기존 관리자 판정을 확인하고, 운영 PostgreSQL의 기본 함수 ACL(`service_role=X/postgres` 포함)에 대응해 `PUBLIC, anon, authenticated, service_role`을 명시 회수한 뒤 `authenticated`에만 `EXECUTE`를 부여한다. 공용 `DEFAULT PRIVILEGES`는 변경하지 않으며, 커밋 직전 트랜잭션 내부에서 `pg_catalog.aclexplode(proacl)`로 소유자·`authenticated` 외 예상치 못한 명시적 `EXECUTE` 권한이 남지 않았는지 fail-closed 검증한다. 새 객체만 만들고 롤백 시 두 함수만 제거한다. 기존 함수가 있으면 덮어쓰지 않는다.

격리 PostgreSQL 17.12에서 제한 DB에 CONNECT가 없는 `authenticated` 직접 집계는 `42501`이었다. 클라이언트에 전체 통계나 세션 테이블 권한을 주는 대신 신뢰된 소유자의 내부 함수만 전체 합계 `bigint`를 반환한다. 2026-12-21 ChatGPT 독립 읽기 전용 운영 점검에서 PostgreSQL 17.12, `postgres`의 `pg_read_all_stats` 및 `auth.sessions(id, user_id)` 가시성, 클러스터 3개 DB 합계 `27,867,857 bytes`(현재 DB `12,596,915 bytes`, `sfc-media` 1건 `833,853 bytes`, 당시 스냅샷)을 확인했으며, 적용 직전 `sfc_private` Data API 비노출과 기존 ACL 기준선을 재확인한다. 권한 부족을 우회하려고 기존 RLS를 완화하지 않는다.

[Supabase 세션 문서](https://supabase.com/docs/guides/auth/sessions)에 따라 로그아웃으로 세션 행이 삭제된 후에는 기존 미만료 JWT도 이 함수에서 거부한다. 행이 남는 시간 제한이나 로그아웃 요청 실패까지 즉시 차단한다고 보장하지 않는다. 기존 CMS 인증 정책은 유지한다.

- **로컬 격리 검증 (`PASS`):** `scripts/verify-usage-rpc-local-docker.sh`(`postgres:17.12-alpine` + `supabase/gotrue:v2.164.0` + `postgrest/postgrest:v12.2.3`, `127.0.0.1` 전용 바인딩·실행별 난수 자격증명·자동 cleanup)에서 운영 `DEFAULT PRIVILEGES` 재현·`aclexplode` fail-closed 중단·`service_role` 회수·기존 ACL 불변 포함 SQL 10종(`A1~A9`, `A4b`)과 **strict 6사례(권한 회수·로그아웃 전후 동일 JWT `200 → 403/42501` 전환 증거 포함) + 경계 3사례 + 롤백 후 `404 PGRST202` 스키마 캐시 복귀**를 통과. `tests/usage-rpc-contract-unit.mjs` 및 `tests/verify-usage-rpc-jwt-unit.mjs`(strict/partial, 타임아웃, 리다이렉트 차단, 비밀정보 미출력 11종)를 `npm test`에 편입.
- **실운영 적용 상태 (`PASS`):** #72 운영 RPC 설치 및 strict 8/8, 임시 계정 원복, 소유자 두 게이지 확인 완료. 공식 Dashboard 수치 비교 미확인. [완료 기록](RPC_PRODUCTION_VALIDATION_2026-12-21.md). 운영 SQL 재실행 금지.
- **잔여 승인 항목:** MFA·운영자 계정 복구, RPC 외 CMS/Storage의 RP-5C 실권한·격리 복원, 기존 `auth_leaked_password_protection` 경고 검토는 별도 승인 후 진행.
