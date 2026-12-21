# SFC v3.0.2 — 운영 DB 용량 RPC 적용·롤백·실권한 검증 Runbook

**2026-12-21 운영 RPC 완료 (#72):** 병합 전 main `15b18f7`(#74 및 후속 공개 Research 수정 포함). 검증 SQL blob `1616988528a2d05429940b174bca8a0b08ff0190` 운영 설치, 실제 JWT strict 8/8 PASS(실패·부분·미실행 0), 동일 미만료 JWT 권한 회수 및 로그아웃 전후 거부, 실제 자연 만료, private schema 차단, RPC/직접 SQL `27,908,817 bytes` 일치(3/3 DB). 임시 계정·세션·refresh token 0, 기존 관리자 및 Auth 각 1명, 기존 RLS/ACL/DEFAULT PRIVILEGES 보존, 신규 Advisor 경고 0(기존 유출 비밀번호 보호 WARN 1). 소유자 Studio 두 게이지 정상 확인 및 전용 Secret key 폐기·Codex HTTP 시크릿 제거 보고 완료. 공식 Dashboard Usage 수치는 별도 미확인. D4 미적용, #73 별도 검증·승인; 기타 RP-5C·MFA/복구·격리 복원·v3.1~3.4/PERF2·3/H0~H4 유지. 아래 과거 미적용/미검증 상태는 당시 이력이다. [운영 완료 기록](RPC_PRODUCTION_VALIDATION_2026-12-21.md).

> **현재 상태:** 운영 RPC 적용 및 strict 8/8 PASS, 계정 원복·소유자 Studio 확인 및 키 정리 완료. 아래는 향후 별도 승인된 재설치/검증/롤백용 절차이며 지금 다시 실행하지 않는다. [실제 완료 기록](RPC_PRODUCTION_VALIDATION_2026-12-21.md).

---

## 1. 아키텍처 및 최소 권한 구조

대상 후보 파일: [`sql/sfc-usage-rpc-candidate.sql`](../sql/sfc-usage-rpc-candidate.sql)

| 객체 | 스키마 | Security | `search_path` | 명시적 함수 ACL (목표) | 유효 실행 권한 |
|---|---|---|---|---|---|
| `public.sfc_db_usage_bytes()` | `public` (Data API 노출) | `SECURITY INVOKER` | `''` | `postgres=X/postgres`, `authenticated=X/postgres` ONLY (`PUBLIC`, `anon`, `service_role` 회수) | `anon=false`, `service_role=false`, `authenticated=true` *(역할 상속으로 `authenticator` 등은 `authenticated` 멤버십을 통해 유효 권한이 `true`일 수 있으나, 명시적 ACL에는 존재하지 않음)* |
| `sfc_private.db_cluster_size_bytes()` | `sfc_private` (Data API 비노출) | `SECURITY DEFINER` | `''` | `postgres=X/postgres`, `authenticated=X/postgres` ONLY (`PUBLIC`, `anon`, `service_role` 회수) | `anon=false`, `service_role=false`, `authenticated=true` *(내부에서 `auth.uid()`, `sfc_private.is_superadmin() is true`, JWT `exp`, `auth.sessions(id, user_id)` 활성 세션 재검증 후 `pg_catalog.pg_database` 전체 합산 `bigint` 반환; 1개 DB라도 누락 시 fail-closed)* |

- **운영 기본 함수 ACL 대응 (P1-01):** 운영 Supabase `postgres` 역할의 기본 함수 ACL은 `postgres=X/postgres, anon=X/postgres, authenticated=X/postgres, service_role=X/postgres`다. 본 SQL은 공용 `DEFAULT PRIVILEGES`를 변경하지 않으면서 두 신규 함수에서 `public, anon, authenticated, service_role`을 명시 회수한 뒤 `authenticated`에만 `EXECUTE`를 부여하고, **커밋 직전 트랜잭션 내부에서 `pg_catalog.aclexplode(proacl)`로 소유자·`authenticated` 외 어떠한 명시적 `EXECUTE` 권한도 남지 않았는지 fail-closed 검사**한다. 예기치 못한 추가 명시적 권한이 남아 있으면 트랜잭션이 자동 중단·롤백된다.
- 기존 테이블·행·RLS 정책·`sfc_private.is_superadmin()`·Auth 설정·`DEFAULT PRIVILEGES`·`sfc_private` 노출 범위를 변경하지 않는다.
- `CREATE FUNCTION` (비덮어쓰기)을 사용해 동명 함수 충돌 시 즉시 중단한다.

---

## 2. 독립 확인된 운영 환경 기준선 및 적용 직전 재확인 (읽기 전용)

### 2.1 2026-12-21 ChatGPT 독립 읽기 전용 조회 기준선 (참고 스냅샷 — 적용 직전 재확인 필수)
- **PostgreSQL / 역할:** `ACTIVE_HEALTHY`, PostgreSQL `17.12`, 실행 역할 `postgres` (`pg_read_all_stats` 보유), `sfc_private` 존재, `authenticated`의 `sfc_private` USAGE 및 `sfc_private.is_superadmin()` EXECUTE 보유, `postgres`의 `auth.sessions(id, user_id)` SELECT 및 `auth.uid()`/`auth.jwt()` EXECUTE 보유, `auth.sessions` 컬럼(`id: uuid`, `user_id: uuid`, `not_after: timestamptz`).
- **기존 관리자/객체:** `cms_admins` 1명 *(고정값으로 가정 금지 — 적용 직전 재조회)*, `cms_developers` 미설치, `public.sfc_db_usage_bytes()` 및 `sfc_private.db_cluster_size_bytes()` 미설치(충돌 0건).
- **용량 스냅샷 (측정 당시 기준 · 실시간 운영값 보장 아님):** 전체 클러스터 3개 DB 모두 측정 성공, 클러스터 합계 `27,867,857 bytes`, 현재 DB `12,596,915 bytes`, `sfc-media` 객체 1건 합계 `833,853 bytes` (메타데이터 누락 0건).
- **기존 Security Advisor 경고:** `auth_leaked_password_protection` WARN 1건 (본 RPC와 무관한 기존 경고; 별도 승인 대상).

### 2.2 적용 직전 운영 Supabase SQL Editor 읽기 전용 사전 점검 쿼리
실제 적용 직전 대상 프로젝트(`nnoicikkennbihjdoivt`)에서 아래 쿼리를 실행해 변동 여부를 확인한다. (비밀정보·이메일·JWT 출력/기록 금지)

```sql
-- 1. PostgreSQL 버전 및 현재 역할/권한 확인
select version() as pg_version, current_user as executor_role,
       pg_has_role(current_user, 'pg_read_all_stats', 'MEMBER') as has_read_all_stats;

-- 2. 기존 스키마·함수·DEFAULT PRIVILEGES ACL 기준선 기록 (설치·롤백 후 비교용)
select nspname, pg_get_userbyid(nspowner) as owner, nspacl
from pg_namespace where nspname in ('public', 'sfc_private', 'auth') order by nspname;

select p.proname, pg_get_userbyid(p.proowner) as owner, p.prosecdef, p.proconfig, p.proacl
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'sfc_private' and p.proname = 'is_superadmin';

select n.nspname, d.defaclobjtype::text as objtype, d.defaclacl
from pg_default_acl d join pg_namespace n on n.oid = d.defaclnamespace
where n.nspname in ('public', 'sfc_private') order by 1, 2;

select
  has_schema_privilege('authenticated', 'sfc_private', 'USAGE') as auth_has_private_usage,
  has_function_privilege('authenticated', 'sfc_private.is_superadmin()', 'EXECUTE') as auth_has_is_superadmin;

-- 3. 동명 함수 미설치 확인 (0 rows 기대)
select n.nspname, p.proname
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where (n.nspname = 'public' and p.proname = 'sfc_db_usage_bytes')
   or (n.nspname = 'sfc_private' and p.proname = 'db_cluster_size_bytes');

-- 4. auth.sessions 구조 및 전체 DB 클러스터 크기 최신 기준선
select column_name, data_type
from information_schema.columns
where table_schema = 'auth' and table_name = 'sessions'
  and column_name in ('id', 'user_id', 'not_after')
order by column_name;

select count(*) as db_count, count(bytes) as measured_count, sum(bytes)::bigint as cluster_bytes
from (select pg_database_size(oid) as bytes from pg_database offset 0) s;

-- 5. 현재 cms_admins 인원 수 재확인 (1 <= count <= 3; 임시 관리자 추가 여유 확인, 이메일 출력 금지)
select count(*) as active_superadmin_count from public.cms_admins;
```

---

## 3. 운영 적용 전 최종 게이트 체크리스트 (15개 필수 조건)

아래 15개 조건 중 하나라도 미충족이면 운영 SQL 적용을 보류한다.

- [ ] **1.** 최신 `main` 및 최종 후보 PR #72의 필수 CI(`qa`, `browser` 17종) 및 Preview QA 모두 `SUCCESS`.
- [ ] **2.** ChatGPT 독립 검수 통과 확인.
- [ ] **3.** 정확한 운영 Supabase 프로젝트(`nnoicikkennbihjdoivt`) 식별 확인.
- [ ] **4.** 운영 Data API의 실제 노출 스키마에 `sfc_private` 미포함 재확인 (`Settings → API → Exposed schemas` 및 `Content-Profile: sfc_private` → `HTTP 406 PGRST106`).
- [ ] **5.** 기존 스키마·`sfc_private.is_superadmin()`·`pg_default_acl` 기준선 확보 (2.2절 #2).
- [ ] **6.** 신규 함수 이름 충돌 `0건` 확인 (2.2절 #3).
- [ ] **7.** 신뢰된 SQL 실행 역할(`postgres`) 확인 (2.2절 #1).
- [ ] **8.** 전체 데이터베이스 집계 가능(`db_count = measured_count`, `cluster_bytes > 0`) 확인 (2.2절 #4).
- [ ] **9.** `auth.sessions(id, user_id)` 접근 가능 확인 (2.2절 #4).
- [ ] **10.** 실제 운영 JWT 6사례 strict 시험에 필요한 실행 환경 및 안전한 자격 증명 전달 수단 확보.
- [ ] **11.** 임시 테스트 계정 생성·권한 부여/회수·세션 종료·원복 범위에 대한 사용자 승인 확보 및 현재 관리자 인원(`count = 1`, 임시 관리자 2석 확보) 확인.
- [ ] **12.** 실패 시 즉시 롤백 SQL을 실행할 수 있는 SQL Editor 세션 확보.
- [ ] **13.** 설치 전 Security Advisor 기존 경고(`auth_leaked_password_protection` WARN 1건 등) 기록 완료.
- [ ] **14.** 설치 직전 운영 DB·Storage 기준선(2.2절 #4 및 Dashboard Usage) 기록 완료.
- [ ] **15.** 운영 SQL 설치 및 실운영 JWT 시험에 대한 최종 사용자 명시 승인 확보.

---

## 4. 운영 SQL 적용 및 설치 직후 ACL 검증 절차

1. Supabase Dashboard → **SQL Editor**에서 [`sql/sfc-usage-rpc-candidate.sql`](../sql/sfc-usage-rpc-candidate.sql) 본문(`begin;` ~ `commit;`)을 단일 트랜잭션으로 실행한다.
   - 설치 도중 사전 권한 부족, 동명 함수 충돌, 또는 `aclexplode(proacl)`의 예기치 않은 명시적 `EXECUTE` 권한 발견 시 트랜잭션이 자동으로 중단·롤백된다.
2. PostgREST 스키마 캐시를 즉시 갱신한다:
   ```sql
   notify pgrst, 'reload schema';
   ```
3. 설치 직후 **명시적 ACL(`aclexplode`)과 유효 권한(`has_function_privilege`)을 구분**해 확인한다:
   ```sql
   -- 3-1. 함수 정의·소유자·prosecdef·proconfig·원시 proacl 확인
   select n.nspname, p.proname, pg_get_userbyid(p.proowner) as owner,
          p.prosecdef, p.proconfig, p.proacl
   from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where (n.nspname = 'public' and p.proname = 'sfc_db_usage_bytes')
      or (n.nspname = 'sfc_private' and p.proname = 'db_cluster_size_bytes')
   order by 1, 2;

   -- 3-2. 명시적 ACL 분해 (기대: 각 함수당 owner=postgres, grantee=authenticated 2건만 존재; PUBLIC/anon/service_role 0건)
   select n.nspname || '.' || p.proname as fn,
          case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end as explicit_grantee,
          a.privilege_type
   from pg_proc p
   join pg_namespace n on n.oid = p.pronamespace
   cross join lateral aclexplode(p.proacl) as a
   where (n.nspname = 'public' and p.proname = 'sfc_db_usage_bytes')
      or (n.nspname = 'sfc_private' and p.proname = 'db_cluster_size_bytes')
   order by 1, 2;

   -- 3-3. 유효 실행 권한 확인 (기대: anon=false, service_role=false, authenticated=true)
   select
     has_function_privilege('anon', 'public.sfc_db_usage_bytes()', 'EXECUTE') as anon_pub,
     has_function_privilege('service_role', 'public.sfc_db_usage_bytes()', 'EXECUTE') as svc_pub,
     has_function_privilege('authenticated', 'public.sfc_db_usage_bytes()', 'EXECUTE') as auth_pub,
     has_function_privilege('anon', 'sfc_private.db_cluster_size_bytes()', 'EXECUTE') as anon_priv,
     has_function_privilege('service_role', 'sfc_private.db_cluster_size_bytes()', 'EXECUTE') as svc_priv,
     has_function_privilege('authenticated', 'sfc_private.db_cluster_size_bytes()', 'EXECUTE') as auth_priv;
   ```
4. **중요:** 설치 직후 같은 작업 창구에서 즉시 **5절의 실제 운영 JWT 6사례 strict 검증**을 수행한다. 검증되지 않은 RPC를 운영에 방치하지 않는다.

---

## 5. 실제 운영 JWT 6사례 단계별 검증 · 임시 계정 및 원복 절차

> **설계 원칙 (P1-03 · P2):**
> - **기존 운영 superadmin 계정을 권한 회수·삭제 시험 대상으로 절대 사용하지 않는다.**
> - 운영 관리자 정원(`1 <= count <= 3`)을 항상 유지한다. 적용 시점에 `select count(*) from public.cms_admins;`를 재확인해 여유가 있을 때만 임시 관리자를 추가한다.
> - **HTTP 403/401 응답만으로 상태 전환을 입증하지 않는다.** `scripts/verify-usage-rpc-jwt.mjs`의 `--record-pre-state`로 **동일 JWT가 변경 직전 실제 `HTTP 200`을 반환했음**을 SHA-256 해시 증거 파일(권한 `0600`, 원문 토큰 미저장)에 기록한 뒤, 상태 전환(권한 회수 / `POST /logout?scope=local`)을 수행하고 strict 모드로 사후 거부를 검증한다.
> - **시험 역할 분리:** 운영 관리자 1명인 현재 구조에서 임시 관리자 A(정상/로그아웃), B(권한 회수), 임시 비관리자 1명을 사용한다. A의 권한을 strict 시험 종료까지 유지한다. B만 회수한다. 기존 운영 관리자는 변경하지 않는다. 관리자 정원 여유가 2석 미만이면 시험을 보류한다. 개발자 역할 분리는 이 시험 및 원복 이후 별도 D4 작업으로 진행한다.
> - **비밀정보 보호:** 셸 명령줄에 토큰·API 키·비밀번호를 직접 입력하지 않는다(셸 히스토리 노출 방지). 반드시 `read -rs` 대화형 입력(또는 승인된 비밀 관리자 주입)을 사용하고 종료 직후 `unset` 및 임시 증거 파일 삭제(`rm -f`)를 실행한다.

### 5.1 임시 테스트 계정 준비 (별도 승인 후)
1. **비관리자 임시 계정 (`test-nonadmin`):** Supabase Dashboard → Authentication → Users에서 임시 이메일 계정 1개 생성 (`public.cms_admins`에 등록하지 않음) → 로그인해 미만료 JWT 확보.
2. **임시 관리자 A:** verified Auth 계정을 추가하고 서로 다른 세션 A1(정상 Case 3), A2(로그아웃 Case 6)를 확보한다. A1과 A의 관리자 권한은 strict 시험 종료까지 유지한다.
3. **임시 관리자 B:** 별도 verified Auth 계정을 추가하고 세션 B1(권한 회수 Case 4)을 확보한다. 기존 운영 관리자 1명 + A + B = 최대 3명. 기존 운영 관리자 계정은 시험에 사용하거나 변경하지 않는다.
4. **만료 JWT (Case 5):** RPC 설치 전 임시 비관리자 계정의 실제 미만료 JWT를 Auth `/user`로 확인하고 `--record-pre-state expire` 증거를 생성한다. 동일 토큰이 자연 만료된 후 사용(`SFC_RPC_EXPIRED_PROVENANCE=auth_issued`). 이 준비가 끝나기 전 RPC 설치 금지. *운영 JWT 만료 시간을 임의 변경하거나 운영 JWT 서명 키를 추출·노출하지 않는다. 격리 Docker의 `local_synthetic_hs256` 만료 토큰과 운영 Auth 발급 `auth_issued` 만료 토큰은 항상 구분 기록한다.*

### 5.2 단계별 실행 명령 (셸 히스토리에 비밀값 미기록)

```bash
# 0. RPC 설치 전 임시 증거 파일 생성 (토큰 원문 미저장, SHA-256 해시와 상태 메타만 저장)
EVIDENCE_FILE="$(mktemp /tmp/sfc-rpc-prod-evidence-XXXXXX.json)"
chmod 600 "$EVIDENCE_FILE"
printf '{}\n' > "$EVIDENCE_FILE"

export SFC_RPC_REST_URL="https://nnoicikkennbihjdoivt.supabase.co/rest/v1"
export SFC_RPC_AUTH_URL="https://nnoicikkennbihjdoivt.supabase.co/auth/v1"
export SFC_RPC_EXPECTED_HOST="nnoicikkennbihjdoivt.supabase.co"

# 대화형 숨김 입력 (명령 이력에 남지 않음)
read -rsp "Publishable API key: " SFC_RPC_APIKEY; echo
read -rsp "Case 5 auth-issued UNEXPIRED JWT (before RPC install): " SFC_RPC_EXPIRED_JWT; echo
export SFC_RPC_APIKEY SFC_RPC_EXPIRED_JWT SFC_RPC_EXPIRED_PROVENANCE="auth_issued"
node scripts/verify-usage-rpc-jwt.mjs --record-pre-state expire --evidence-file "$EVIDENCE_FILE"
# 동일 E1 JWT의 자연 만료 확인 후에만 RPC 설치. E1 갱신/교체 금지.
# 설치 직후 새 A1/A2/B1/N1 활성 JWT를 발급한다. 미리 발급하고 인계 대기하지 않는다.
# 설치 직후, 새로운 미만료 시험 JWT를 안전하게 입력한다.
read -rsp "Case 2 non-admin JWT: " SFC_RPC_NONADMIN_JWT; echo
read -rsp "Case 3 temp-admin A session A1 JWT: " SFC_RPC_ADMIN_JWT; echo
read -rsp "Case 6 temp-admin A session A2 JWT (BEFORE logout): " SFC_RPC_LOGGED_OUT_JWT; echo
read -rsp "Case 4 temp-admin B session B1 JWT (BEFORE revoke): " SFC_RPC_REVOKED_JWT; echo
read -rp  "Direct SQL cluster_bytes (from 2.2 #4): " SFC_RPC_DIRECT_BYTES
export SFC_RPC_APIKEY SFC_RPC_NONADMIN_JWT SFC_RPC_ADMIN_JWT \
       SFC_RPC_LOGGED_OUT_JWT SFC_RPC_REVOKED_JWT SFC_RPC_EXPIRED_JWT \
       SFC_RPC_DIRECT_BYTES SFC_RPC_EXPIRED_PROVENANCE="auth_issued"

# 1. [사전 증거] Case 6: 로그아웃 직전 동일 JWT가 실제 HTTP 200 반환함을 기록
node scripts/verify-usage-rpc-jwt.mjs --record-pre-state logout --evidence-file "$EVIDENCE_FILE"

# 2. [상태 전환] Case 6: 세션 A2만 실제 Supabase Auth POST /logout?scope=local로 종료
curl -fsS -X POST "${SFC_RPC_AUTH_URL}/logout?scope=local" \
  -H "apikey: ${SFC_RPC_APIKEY}" \
  -H "Authorization: Bearer ${SFC_RPC_LOGGED_OUT_JWT}" -o /dev/null -w "LOGOUT_HTTP=%{http_code}\n"
# (SQL Editor에서 세션 A2의 auth.sessions 행이 삭제됐고 임시 관리자 A의 cms_admins 행 및 A1은 유지 중임을 확인)

# 3. [사전 증거] Case 4: 권한 회수 직전 동일 JWT(세션 B1)가 실제 HTTP 200 반환함을 기록
node scripts/verify-usage-rpc-jwt.mjs --record-pre-state revoke --evidence-file "$EVIDENCE_FILE"

# 4. [상태 전환] Case 4: Supabase SQL Editor에서 임시 관리자 B 행만 public.cms_admins에서 DELETE
#    (세션 B1은 만료 전이며 auth.sessions에 남아 있는 상태 유지)

# 5. [사후 STRICT 전체 검증] 6사례 + 비공개 스키마 차단 + 직조회 교차검증 + 상태 전환 증거 일괄 검증
#    (하나라도 FAIL / NOT_RUN / PARTIAL이면 non-zero exit)
node scripts/verify-usage-rpc-jwt.mjs --evidence-file "$EVIDENCE_FILE"

# 6. 메모리 환경변수 및 임시 증거 파일 즉시 정리
unset SFC_RPC_APIKEY SFC_RPC_NONADMIN_JWT SFC_RPC_ADMIN_JWT \
      SFC_RPC_LOGGED_OUT_JWT SFC_RPC_REVOKED_JWT SFC_RPC_EXPIRED_JWT \
      SFC_RPC_DIRECT_BYTES SFC_RPC_EXPIRED_PROVENANCE
rm -f "$EVIDENCE_FILE"
```

| 검증 항목 | 사전 상태 확인 | 사후 기대 응답 |
|---|---|---|
| Case 1 — 익명 | Bearer 없음 + 올바른 공개 `apikey` | `401`/`403` + `42501` (`Invalid API key`·`404`는 `FAIL`) |
| Case 2 — 비관리자 | 미만료 JWT + `GET /auth/v1/user` `200` + `cms_admins` 미소속 | `403` (`42501`) |
| Case 3 — 승인 관리자 | 미만료 JWT + `GET /auth/v1/user` `200` + 활성 세션 | `200` + 양의 `bigint` + 직조회 SQL 허용 오차 이내 |
| Extra — `sfc_private` | `Content-Profile: sfc_private` 호출 | `406` (`PGRST106`) |
| Case 4 — 권한 회수 관리자 | 동일 JWT 사전 `200` 증거 + `cms_admins` 삭제 + `GET /user` 여전히 `200` + 미만료 | `403` (`42501`) |
| Case 5 — 만료 JWT | `exp <= now` + 동일 토큰의 설치 전 Auth 200 증거 + 운영 Auth 발급(`auth_issued`) | `401` (`jwt_expired` / `PGRST301`; 서명 위조 `JWSInvalidSignature`는 `FAIL`) |
| Case 6 — 로그아웃 후 재사용 | 동일 JWT 사전 `200` 증거 + `POST /logout?scope=local` + 세션 삭제 + 미만료 | `403` (`42501`, `active session required`) |

### 5.3 성공·실패 무관 필수 원복 체크리스트 (검증 종료 즉시 실행)
검증이 통과했든 실패했든 아래 원복을 반드시 완료한다:
1. 임시 관리자 A/B의 `public.cms_admins` 행 제거 확인 (`select count(*) from public.cms_admins;` → 기존 운영 관리자 수와 일치, 최소 1명·최대 3명 유지).
2. 임시 계정들의 잔여 세션 종료 확인.
3. Supabase Dashboard → Authentication → Users에서 임시 테스트 계정 3개(비관리자, A, B) 영구 삭제.
4. 기존 운영 게시물·운영진·`sfc-media` Storage 무변경 확인 및 `npm run guard:public` 재실행.
5. **보안 시험이 1건이라도 실패한 경우:** 즉시 **7절 롤백 SQL**로 신규 함수 2개만 제거 + `notify pgrst, 'reload schema'` 실행 + Studio 및 공개 사이트 정상 동작 확인.
6. Security Advisor에서 기존 1건(`auth_leaked_password_protection`) 외 신규 경고 0건 확인.

---

## 6. DB 실측값 3자 교차검증 절차

운영 적용 및 5절 strict 검증 통과 후 Studio `운영 · 용량 · 계정` → **`용량 조회 · 새로고침 ↻`**을 눌러 아래 3개 값을 함께 기록·비교한다.

1. **Studio RPC 반환 바이트 수:** `public.sfc_db_usage_bytes()` → UI `데이터베이스` 카드(`PostgreSQL 실측 (클러스터 합계)`).
2. **운영 PostgreSQL 직접 SQL 집계:** `select sum(pg_database_size(oid))::bigint from pg_database;` (2.2절 #4).
3. **Supabase 공식 Dashboard (이번 완료 기록에서는 수치 미확인):** **Reports → Database**의 Database Size 및 **Organization → Billing / Usage**의 Database Size / Disk Size.

> **해석 기준:** (1)과 (2)는 동일 `pg_database_size` 클러스터 스냅샷이므로 같은 시점 기준 매우 근접(수 KB~수 MB 이내)해야 한다. (3) 공식 Usage는 **조직 전체·청구기간 일일 평균**과 수집 지연이 반영되며, **Disk Size (Free 2 GB)**에는 WAL·시스템 로그가 포함되므로 (1)/(2)와 다르게 표시되는 것이 정상이다.

---

## 7. 즉시 롤백 기준 및 비파괴 롤백 SQL

### 즉시 롤백 권고 조건 (하나라도 발생 시 즉시 실행)
- 익명·비관리자·권한 회수·만료·로그아웃 세션 중 하나라도 `200` 응답 허용.
- 설치 후 `aclexplode(proacl)`에 소유자·`authenticated` 외 예상치 못한 명시적 권한 발견.
- 기존 Studio 관리자 로그인·게시물·설정·Storage·공개 사이트 기능 장애.
- 음수·NULL·비정상 DB 집계값 반환 또는 `incomplete database measurement` 지속 발생.
- 의도하지 않은 스키마/권한 변경 또는 Security Advisor 신규 중대 경고 발생.

### 롤백 SQL (신규 함수 2개만 제거 · 기존 테이블/데이터/RLS/DEFAULT PRIVILEGES 무변경)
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
3. 2.2절 #2 쿼리 재실행으로 기존 `public`/`sfc_private` 스키마 ACL, `sfc_private.is_superadmin()` ACL, `pg_default_acl` 기준선 불변 확인.
4. 기존 공개 홈페이지·Studio 글쓰기 정상 동작 확인.

---

## 8. RP-5C 잔여 보안 검증과의 연계

5절의 임시 비관리자·임시 관리자 계정을 승인받아 생성한 기회에 아래 **RP-5C 잔여 실환경 시험**을 동일 창구에서 연계 검증할 수 있다:
- **연계 가능 (권장):** 비관리자 JWT의 `cms_posts`(초안/예약/휴지통)·`cms_admins`·`cms_post_revisions`·`sfc-media` 쓰기 거부 및 권한 회수 직후 쓰기 차단 확인.
- **별도 승인 트랙 유지:** GitHub·Supabase 2단계 인증(MFA) 및 운영자 계정 복구 수단 등록, 실제 백업·격리 복원 훈련(H3), `photo_url` 운영 migration(`sql/sfc-people-photo-candidate.sql`), 유출 비밀번호 보호 경고(`auth_leaked_password_protection`) 검토, 운영자·개발자 권한 분리(`D3.1`).
