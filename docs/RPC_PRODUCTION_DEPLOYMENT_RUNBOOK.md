# SFC v3.0.2 — 운영 DB 용량 RPC 적용·롤백·실권한 검증 Runbook

> **현재 상태 (2026-12-20 기준):** 프런트엔드(`v3.0.2` #70, `v3.0.3` #71, `main` `34595d0`)는 배포 완료. **`sql/sfc-usage-rpc-candidate.sql`은 운영 Supabase에 미적용(`NOT RUN`)**이며, 실제 운영 JWT 6가지 권한 시험도 `NOT RUN`이다. 이 문서는 **ChatGPT 독립 검수 및 사용자 별도 승인 이후** 운영 SQL 적용·검증·롤백을 안전하게 실행하기 위한 표준 절차다.

---

## 1. 아키텍처 및 최소 권한 구조

대상 후보 파일: [`sql/sfc-usage-rpc-candidate.sql`](../sql/sfc-usage-rpc-candidate.sql) (기존 후보 유지, 무변경 검증 완료)

| 객체 | 스키마 | Security | `search_path` | 실행 권한 | 역할 |
|---|---|---|---|---|---|
| `public.sfc_db_usage_bytes()` | `public` (Data API 노출) | `SECURITY INVOKER` | `''` | `authenticated` ONLY (`PUBLIC`, `anon` REVOKE) | 1차 `auth.uid()` + `sfc_private.is_superadmin()` 검사 후 비공개 집계 함수 호출, 단일 `bigint` 반환 |
| `sfc_private.db_cluster_size_bytes()` | `sfc_private` (Data API 비노출 · 실서버 `HTTP 406 PGRST106` 확인) | `SECURITY DEFINER` | `''` | `authenticated` ONLY (`PUBLIC`, `anon` REVOKE) | `auth.uid()`, `sfc_private.is_superadmin() is true`, JWT `exp` 숫자 형식 및 미래 시각, `auth.sessions(id, user_id)` 활성 행 존재 여부 재검증 후 `pg_catalog.pg_database` 전체 `pg_database_size(oid)` 합계 `bigint` 반환. 단 1개 DB라도 누락/NULL이면 `incomplete database measurement` 예외로 fail-closed |

- 기존 테이블·행·RLS 정책·`sfc_private.is_superadmin()`·Auth 설정·`sfc_private` 노출 범위를 변경하지 않는다.
- `CREATE FUNCTION` (비덮어쓰기)을 사용하여 예기치 않은 동명 함수 충돌 시 즉시 중단한다.
- 사전 점검 블록에서 `authenticated`의 기존 `sfc_private` USAGE 및 `sfc_private.is_superadmin()` EXECUTE 권한이 없으면 설치를 중단한다.

---

## 2. 운영 SQL 적용 전 필수 사전 점검 (읽기 전용 · Supabase SQL Editor)

실제 설치 전 Supabase Dashboard → **SQL Editor**에서 아래 **읽기 전용** 쿼리를 실행해 운영 프로젝트(`nnoicikkennbihjdoivt`) 상태를 확인한다. (비밀정보·실제 이메일·JWT는 기록하지 않는다.)

```sql
-- 1. PostgreSQL 버전 및 현재 역할/권한 확인
select version() as pg_version, current_user as executor_role;
select pg_has_role(current_user, 'pg_read_all_stats', 'MEMBER') as has_read_all_stats;

-- 2. sfc_private 스키마 및 기존 is_superadmin() 정의·권한 확인
select nspname, pg_get_userbyid(nspowner) as owner
from pg_namespace where nspname in ('public', 'sfc_private', 'auth');

select p.proname, pg_get_userbyid(p.proowner) as owner, p.prosecdef, p.proconfig
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'sfc_private' and p.proname = 'is_superadmin';

select
  has_schema_privilege('authenticated', 'sfc_private', 'USAGE') as auth_has_private_usage,
  has_function_privilege('authenticated', 'sfc_private.is_superadmin()', 'EXECUTE') as auth_has_is_superadmin;

-- 3. 동명 함수 미설치 확인 (0 rows 기대)
select n.nspname, p.proname
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where (n.nspname = 'public' and p.proname = 'sfc_db_usage_bytes')
   or (n.nspname = 'sfc_private' and p.proname = 'db_cluster_size_bytes');

-- 4. auth.sessions 구조 및 가시성 확인
select column_name, data_type
from information_schema.columns
where table_schema = 'auth' and table_name = 'sessions'
  and column_name in ('id', 'user_id', 'not_after')
order by column_name;

-- 5. 전체 DB 클러스터 크기 직접 집계 가능 여부 및 기준선(bytes) 확인
select
  count(*) as db_count,
  count(bytes) as measured_count,
  sum(bytes)::bigint as cluster_bytes
from (select pg_database_size(oid) as bytes from pg_database offset 0) s;

-- 6. 현재 cms_admins 인원 수 확인 (최대 3명, 최소 1명 유지; 이메일 출력 금지)
select count(*) as active_superadmin_count from public.cms_admins;
```

### 추가 대시보드 사전 확인 항목
- **Settings → API → Exposed schemas:** `public, graphql_public`만 노출 (`sfc_private` 미포함 — 이미 2026-12-20 익명 `Content-Profile: sfc_private` 프로브에서 `HTTP 406 PGRST106` 직접 확인).
- **Database → Security Advisor:** 설치 전 경고 목록 기록 (설치 후 신규 경고 발생 여부 비교용).
- **Billing / Usage:** 프로젝트 요금제(Free Plan: DB 500 MB / Storage 1 GB, 10진 SI 기준) 및 현재 Dashboard 표시값 기록.

---

## 3. 운영 SQL 적용 절차 (사용자 승인 후 실행)

1. Supabase Dashboard → **SQL Editor**에서 [`sql/sfc-usage-rpc-candidate.sql`](../sql/sfc-usage-rpc-candidate.sql) 본문(`begin;` ~ `commit;`)을 그대로 실행한다.
2. PostgREST 스키마 캐시를 즉시 갱신한다:
   ```sql
   notify pgrst, 'reload schema';
   ```
3. 설치 직후 객체·소유자·권한을 읽기 전용으로 확인한다:
   ```sql
   select n.nspname, p.proname, pg_get_userbyid(p.proowner) as owner, p.prosecdef, p.proconfig
   from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where (n.nspname = 'public' and p.proname = 'sfc_db_usage_bytes')
      or (n.nspname = 'sfc_private' and p.proname = 'db_cluster_size_bytes');

   select
     has_function_privilege('anon', 'public.sfc_db_usage_bytes()', 'EXECUTE') as anon_pub,
     has_function_privilege('authenticated', 'public.sfc_db_usage_bytes()', 'EXECUTE') as auth_pub,
     has_function_privilege('anon', 'sfc_private.db_cluster_size_bytes()', 'EXECUTE') as anon_priv,
     has_function_privilege('authenticated', 'sfc_private.db_cluster_size_bytes()', 'EXECUTE') as auth_priv;
   -- 기대 결과: anon_pub=false, auth_pub=true, anon_priv=false, auth_priv=true
   ```
4. **중요:** 운영 적용 직후 같은 세션에서 **4절의 실환경 6가지 JWT 시험**을 즉시 실행한다. 검증되지 않은 RPC를 운영에 장기간 방치하지 않는다.

---

## 4. 실제 운영 JWT 6가지 권한 시험 및 테스트 계정·복구 절차

> **원칙:** 기존 운영 superadmin 계정을 권한 회수·삭제 테스트 대상으로 사용하지 않는다. 운영 관리자 정원(`1 <= count <= 3`)을 절대 위반하지 않는다. 현재 운영 관리자가 1명이므로 임시 테스트 계정을 최대 2개까지 안전하게 활용하고 종료 직후 원복한다.

### 4.1 임시 테스트 계정 구성 (별도 승인 후)
1. **비관리자 테스트 계정 (`test-nonadmin`):** Supabase Dashboard → Authentication → Users에서 임시 이메일 계정 1개 생성 (`public.cms_admins`에 **추가하지 않음**).
2. **회수 시험용 임시 관리자 계정 (`test-revoke-admin`):** 별도 임시 Auth 계정 1개 생성 → `public.cms_admins`에 임시 추가(총 관리자 2명, 상한 3명 이내) → 로그인해 JWT 확보 → `public.cms_admins`에서 해당 임시 행만 `DELETE`해 권한 회수 상태 생성.
3. **만료 JWT:** 과거 만료된 실제 JWT 또는 짧은 만료 설정의 테스트 토큰 사용.
4. **로그아웃 후 재사용 JWT:** 활성 관리자 세션에서 2번째 임시 로그인으로 JWT를 확보한 뒤 `POST /auth/v1/logout?scope=local` 호출(해당 `auth.sessions` 행만 삭제) 후 저장해 둔 미만료 JWT 재사용.

### 4.2 검증 실행 명령 (저장소 내 재현 가능 스크립트)
토큰·이메일·비밀번호는 셸 환경변수로만 전달하고 파일·로그·채팅에 남기지 않는다.

```bash
SFC_RPC_REST_URL="https://nnoicikkennbihjdoivt.supabase.co/rest/v1" \
SFC_RPC_APIKEY="<publishable_key>" \
SFC_RPC_ADMIN_JWT="<active_superadmin_jwt>" \
SFC_RPC_NONADMIN_JWT="<nonadmin_jwt>" \
SFC_RPC_REVOKED_JWT="<revoked_temp_admin_jwt>" \
SFC_RPC_EXPIRED_JWT="<expired_jwt>" \
SFC_RPC_LOGGED_OUT_JWT="<logged_out_unexpired_jwt>" \
SFC_RPC_DIRECT_BYTES="<direct_sql_cluster_bytes>" \
node scripts/verify-usage-rpc-jwt.mjs
```

| 사례 | 접근 주체 | 기대 HTTP / SQLSTATE |
|---|---|---|
| Case 1 | 익명 (`apikey`만, Bearer 없음) | `401` 또는 `403` (`42501`) |
| Case 2 | 인증된 비관리자 (실 JWT) | `403` (`42501`) |
| Case 3 | 승인된 superadmin (활성 세션 JWT) | `200` + 양의 `bigint` (직접 SQL 집계와 허용 오차 이내) |
| Extra | `Content-Profile: sfc_private` 직접 호출 | `406` (`PGRST106`) |
| Case 4 | 권한 회수된 임시 관리자 (미만료 JWT) | `403` (`42501`, 즉시 거부) |
| Case 5 | 만료된 서명 JWT | `401` (`PGRST301` 또는 `42501`) |
| Case 6 | 로그아웃 후 미만료 JWT 재사용 | `403` (`42501`, `active session required`) |

### 4.3 테스트 종료 후 원복 체크리스트
1. `test-revoke-admin`이 `public.cms_admins`에 남아 있지 않은지 확인 (`select count(*) from public.cms_admins;` → 기존 인원 복귀).
2. Supabase Dashboard → Authentication → Users에서 임시 테스트 계정 2개(`test-nonadmin`, `test-revoke-admin`) 삭제.
3. 테스트 중 생성한 임시 게시물·Storage 파일이 있다면 모두 정리하고 `npm run guard:public`으로 익명 공개 보안 재확인.
4. Security Advisor에서 신규 경고 0건 확인.

---

## 5. DB 실측값 3자 교차검증 절차

운영 적용 후 Studio `운영 · 용량 · 계정` → **`용량 조회 · 새로고침 ↻`**을 눌러 아래 3개 값을 함께 기록·비교한다.

1. **Studio RPC 반환 바이트 수:** `public.sfc_db_usage_bytes()` → UI `데이터베이스` 카드(`PostgreSQL 실측 (클러스터 합계)`).
2. **운영 PostgreSQL 직접 SQL 집계:** `select sum(pg_database_size(oid))::bigint from pg_database;` (2절 쿼리 #5).
3. **Supabase 공식 Dashboard:** **Reports → Database**의 Database Size 및 **Organization → Billing / Usage**의 Database Size / Disk Size.

> **해석 기준 (세 값이 완전히 일치하지 않는 정상 이유):**
> - (1)과 (2)는 동일한 `pg_database_size` 클러스터 스냅샷이므로 같은 시점 기준 매우 근접(수 KB~수 MB 변동 이내)해야 한다.
> - (3) 공식 Usage는 **조직 전체·청구기간 일일 평균**과 수집 지연이 반영되며, **Disk Size (Free 2 GB)**에는 WAL·시스템 로그가 포함되므로 (1)/(2)와 다르게 표시되는 것이 정상이다.

---

## 6. 즉시 롤백 기준 및 롤백 SQL

### 즉시 롤백 권고 조건 (하나라도 발생 시 즉시 실행)
- 익명 또는 비관리자(또는 권한 회수/로그아웃 세션)에서 `200` 응답 허용.
- 기존 Studio 관리자 로그인·게시물·설정·Storage·공개 사이트 기능 장애.
- 음수·NULL·비정상 DB 집계값 반환 또는 `incomplete database measurement` 지속 발생.
- 의도하지 않은 스키마/권한 변경 또는 Security Advisor 중대 경고 신규 발생.

### 롤백 SQL (비파괴 · 기존 테이블/데이터/RLS/권한 무변경)
```sql
begin;
drop function public.sfc_db_usage_bytes();
drop function sfc_private.db_cluster_size_bytes();
commit;
notify pgrst, 'reload schema';
```

### 롤백 후 확인
1. `POST /rest/v1/rpc/sfc_db_usage_bytes` 호출 시 `HTTP 404` (`PGRST202`) 복귀 확인.
2. Studio `운영 · 용량 · 계정` → **`용량 조회 · 새로고침 ↻`**에서 DB 카드가 정상적으로 **`— / 미측정`**(`RPC 미적용 · 미측정`)으로 복귀하는지 확인.
3. 기존 공개 홈페이지·Studio 글쓰기·`sfc_private.is_superadmin()` 정상 동작 확인.

---

## 7. RP-5C 잔여 보안 검증과의 연계

4절의 임시 비관리자·임시 회수 관리자 계정을 승인받아 생성한 기회에, 아래 **RP-5C 잔여 실환경 시험**을 동일 테스트 창구에서 연계 검증하면 운영 계정 조작을 최소화할 수 있다:
- **연계 가능 (권장):** 비관리자 JWT의 `cms_posts`(초안/예약/휴지통)·`cms_admins`·`cms_post_revisions`·`sfc-media` 쓰기 거부 및 권한 회수 직후 쓰기 차단 확인.
- **별도 승인 트랙 유지:** GitHub·Supabase 2단계 인증(MFA) 및 복구 수단 등록, 실제 백업·격리 복원 훈련(H3), `photo_url` 운영 migration(`sql/sfc-people-photo-candidate.sql`), 유출 비밀번호 보호 설정 검토.
