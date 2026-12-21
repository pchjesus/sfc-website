# D4 개발자 권한 적용과 원복

**운영 전환 조건** — [현황](CURRENT_BASELINE.md#d4-status)과 함께 확인한다. MFA 신규 적용은 사용자 결정으로 이관했다. 기존 복구 수단은 확인한다.

1. 쓰기를 중지하고 전체 논리 덤프, 필요한 역할·권한, Auth와 Storage 메타데이터 포함 범위를 확인한다. 관리형 객체의 제외·재생성 조건을 기록한다.
2. 원본 관리자 행·함수·ACL·정책 기준선, restore-private.sql, Studio JSON, PDF 실파일을 별도로 보호한다. 비공개 외부 저장소에서 파일별 크기와 SHA-256을 기록한다.
3. 격리된 호환 환경에 복원해 계정·관리자 행 전체, 게시물·이력·작성자, 정책·함수·권한, 파일 참조와 체크섬을 비교한다. 필수 자료가 누락되거나 복원 검증이 끝나지 않으면 D를 중지한다. 운영 DB에는 복원 시험을 하지 않는다.

**통합 상태 (2026-12-21):** #72 운영 RPC 설치·strict 8/8·계정 원복 완료, [실제 검증 기록](RPC_PRODUCTION_VALIDATION_2026-12-21.md) 참조. #72 병합 여부 및 #73 최신 통합 CI는 live PR에서 확인. D4 운영 SQL 및 실제 소유자 역할 이전은 미실행. 실제 운영진 등록과 별도 운영 승인 전 실행 금지.

**2026-12-21 재검증:** #73 병합 및 Pages SUCCESS, 최신 main `17675a7` 기준 Codex `npm test` PASS, 격리 D4 SQL A01~A14 및 Auth/REST B01~B08 PASS, 추가 합성 pg_dump/pg_restore·등록 시각 보존 리허설 PASS 보고. PostgREST 12.2.3의 404/42P01 대 PGRST205는 PARTIAL 유지. 실제 첫 운영진 인증·관리 권한·로그인 확인, 용량 조회 사용자 확인. 운영 기준선 읽기 점검 완료. **운영 DB 백업/Storage 파일 백업, 실제 JWT 시험 준비 및 운영 SQL/실계정 이전은 NOT RUN 또는 미확인.** MFA는 사용자 결정으로 후속 과제, 복구 수단·백업은 생략하지 않는다. 이 문서는 운영 실행 승인이 아니다.

## 권한 경계

|주체|공개 조회|CMS 비공개 조회·편집 및 운영진 관리|개발자 명부|용량 RPC|
|---|---|---|---|---|
|개발자 0~1명|가능|가능, 운영진 정원 밖|본인 user_id만|활성 세션 필요|
|운영진 1~3명|가능|가능, 본인·마지막 해제 불가|0행|활성 세션 필요|
|기타 인증자|공개 범위|불가|0행|거부|
|익명|공개 범위|불가|접근 불가|거부|

개발자도 마지막 운영진을 해제할 수 없다. 개발자 쓰기는 승인된 DB 소유자만 수행한다. 기존 정책과 용량 RPC가 호출하는 `sfc_private.is_superadmin()`의 이름과 서명을 유지하고 판정만 두 명부의 합집합으로 확장한다. 원 작성자(author_id)는 유지한다. 로그아웃 시 RPC의 활성 세션 검사는 일반 RLS에 자동 전파되지 않는다. 미만료 토큰의 CMS 접근을 끊으려면 명부 회수도 필요하다.

지원서 개인정보는 별도 비공개 테이블·권한·보존 기한·감사 절차로 분리한다. 두 역할에 자동 부여하지 않는다. 공개 버킷에는 빈 양식만 둔다. Studio JSON 백업은 기존 6개 테이블로 유지하며 개발자 명부나 DB 복구본을 대신하지 않는다.

### 기존 helper를 사용하는 22개 정책

공개 읽기 4개와 D4의 신규 `Developer reads own role`은 아래 집계에서 제외한다. Storage는 기존 버킷 조건도 유지한다.

|대상|동작|정책|
|---|---|---|
|public.cms_admins|SELECT|SFC superadmins list|
|public.cms_admins|INSERT|SFC superadmins invite|
|public.cms_admins|DELETE|SFC superadmins remove|
|public.cms_posts|SELECT|SFC superadmins read posts|
|public.cms_posts|INSERT|SFC superadmins create posts|
|public.cms_posts|UPDATE|SFC superadmins update posts|
|public.cms_posts|DELETE|SFC superadmins delete posts|
|public.cms_post_revisions|SELECT|SFC superadmins inspect revisions|
|public.cms_site_settings|INSERT|SFC superadmin settings insert|
|public.cms_site_settings|UPDATE|SFC superadmin settings update|
|public.cms_people|SELECT|SFC admin reads people|
|public.cms_people|INSERT|SFC admin adds people|
|public.cms_people|UPDATE|SFC admin edits people|
|public.cms_people|DELETE|SFC admin deletes people|
|public.cms_sessions|SELECT|SFC admin reads sessions|
|public.cms_sessions|INSERT|SFC admin adds sessions|
|public.cms_sessions|UPDATE|SFC admin edits sessions|
|public.cms_sessions|DELETE|SFC admin deletes sessions|
|storage.objects|SELECT|SFC superadmins media select|
|storage.objects|INSERT|SFC superadmins media insert|
|storage.objects|UPDATE|SFC superadmins media update|
|storage.objects|DELETE|SFC superadmins media delete|

## 사전 점검과 최종 게이트

- [ ] ChatGPT 독립 검수 완료, 승인된 커밋과 CI·Preview QA 확인. 아래 버전별 응답 차이를 명시적으로 검토한다.
- [ ] A와 C 완료, 사용자 별도 운영 승인, 담당자·입회자·점검 시간·중단 기준·임시 계정 정리 범위 확정. 쓰기를 중지하고 복구 리허설과 DB 백업을 확인한다.
- [ ] Dashboard에서 API 노출 스키마에 sfc_private가 없고, 임의 가입이 닫혔으며 관리 계정 복구 수단이 작동하는지 확인한다. MFA는 사용자 명시 결정으로 후속 과제로 기록(검증 완료가 아님). 역할 상속·추가 ACL도 검토한다.
- [ ] 실제 운영 DB 논리 백업(스키마, 데이터, 필요한 Auth/Storage 메타데이터와 역할/권한 범위) 및 Storage 파일 사본을 비공개로 보관하고 복구 가능성을 확인한다. Free 플랜은 자동 백업에 의존하지 않는다. Studio JSON 또는 카탈로그 해시만으로 완료 처리하지 않는다. [공식 백업 안내](https://supabase.com/docs/guides/platform/backups).
- [ ] 이전 직전 원본 관리자 전체 행, 원본 created_at 및 비교용 행 해시를 비공개로 보존하고 원복 시 정확히 복원한다. 기존 두 private 함수의 정의·소유자·ACL 및 RPC/정책/기본 ACL/데이터 기준선을 보존한다.
- [ ] 실제 JWT 시험용 임시 계정과 자연 만료 E1 준비, 새 활성 JWT는 적용 직후 발급. 전용 Secret key는 시험 종료 후 폐기하고 공개 저장소/로그에 기록하지 않는다.
- [ ] 다음 읽기 전용 조회를 대상 DB에서 검토한다. D4 객체 둘은 NULL, USAGE는 참, 기존 함수 및 활성 BEFORE ROW 트리거(31)가 존재해야 한다. 위 22개 정책의 대상·동작·조건, 승인한 #72 RPC 정의와 권한, 운영진 수와 인증 수의 일치도 확인한다. 불일치하면 중지한다.

```sql
begin read only;
select current_database(), current_user, current_setting('server_version'),
  has_schema_privilege('authenticated','sfc_private','USAGE'),
  to_regclass('public.cms_admins'), to_regclass('public.cms_developers'),
  to_regprocedure('sfc_private.guard_developer()');
select tgenabled,tgtype,tgfoid::regprocedure,pg_get_triggerdef(oid)
from pg_trigger where tgrelid='public.cms_admins'::regclass and tgname='sfc_guard_superadmins';
select count(*), count(u.email_confirmed_at)
from public.cms_admins a left join auth.users u on u.id=a.user_id;
select schemaname,tablename,policyname,roles,cmd,qual,with_check from pg_policies
where concat(qual,with_check) like '%is_superadmin%' order by 1,2,3;
select defaclrole::regrole,defaclnamespace::regnamespace,defaclobjtype,defaclacl from pg_default_acl;
select oid::regprocedure,proowner::regrole,proacl,pg_get_functiondef(oid)||';' as ddl
from pg_proc where oid in ('sfc_private.guard_superadmins()'::regprocedure,
  'sfc_private.is_superadmin()'::regprocedure,'public.sfc_db_usage_bytes()'::regprocedure);
commit;
```

기존 두 private 함수의 DDL과 소유자·ACL을 암호화된 별도 보관소에 저장한다. 검토된 CREATE OR REPLACE 두 개와 **기존 ACL만** 재현하는 REVOKE/GRANT를 restore-private.sql로 준비한다. 로컬에서 원래 소유자와 proacl 일치를 입증한 후 사용한다. RPC·공용 기본 권한·기존 정책은 변경하지 않는다. 코드, 로그, 이슈에는 계정 식별자·토큰·조회 원문을 남기지 않는다.

## 승인 후 순서

**A — #72 완결.** 병합과 운영 적용은 별개다. #72 런북에 따른 별도 승인·적용·실측·원복 준비까지 확인한다. 이 절차에서 RPC나 기존 통합 SQL을 재설치하지 않는다.

**C — 첫 운영진 확보.** 승인된 실운영자 한 명의 Auth 초대·이메일 인증 후 기존 소유자가 Studio 계정 관리에서 추가한다. 별도 브라우저에서 당사자 로그인, 비공개 목록과 계정 관리 조회, RPC 성공, 재로그인을 입회 확인한다. 확인 전에는 소유자를 운영진으로 유지하고 D를 보류한다. 임시 계정은 이 증빙에 쓸 수 없다.

**D — 설치와 이전.** 승인된 DB 소유자가 지정 커밋의 sql/sfc-developer-access.sql 전체를 한 번 실행한다. 예외 시 세션을 롤백하고 원인을 조사한다. 아래에서 소유자 외 테이블 권한 0, 열은 authenticated의 user_id SELECT 한 건, 함수는 소유자 외 authenticated의 is_superadmin EXECUTE만 허용한다. 유효 권한은 authenticated만 첫 두 값이 참이고 나머지는 모두 거짓이어야 한다. 불일치 시 이전하지 말고 원복한다.

```sql
select relrowsecurity,relacl from pg_class where oid='public.cms_developers'::regclass;
select attname,attacl from pg_attribute where attrelid='public.cms_developers'::regclass and attacl is not null;
select proname,proowner::regrole,proacl from pg_proc where pronamespace='sfc_private'::regnamespace
  and proname in ('is_superadmin','guard_superadmins','guard_developer');
select r, has_column_privilege(r,'cms_developers','user_id','SELECT'),
  has_function_privilege(r,'sfc_private.is_superadmin()','EXECUTE'),
  has_table_privilege(r,'cms_developers','SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER'),
  has_column_privilege(r,'cms_developers','singleton','SELECT'),
  has_column_privilege(r,'cms_developers','created_at','SELECT'),
  has_function_privilege(r,'sfc_private.guard_developer()','EXECUTE'),
  has_function_privilege(r,'sfc_private.guard_superadmins()','EXECUTE')
from unnest(array['anon','authenticated','service_role']) as t(r);
```

psql 전용 예시다. 로깅과 이력을 끈 보안 세션에서 별도로 대조한 owner_id와 C의 operator_id를 비공개 변수로 주입한다. 이전 직전 잠금 아래 원본 소유자 행 전체 및 created_at, 동일 시간대/직렬화 기준의 md5(row_to_json(a)::text)를 확인하여 비공개 보관본과 대조한다. MCP에서는 psql 메타 명령을 제외하고 검증된 SQL을 한 트랜잭션으로 실행한다. 실패하면 ROLLBACK 후 양쪽 명부를 재확인한다.

```sql
\set ON_ERROR_STOP on
begin;
select pg_advisory_xact_lock(8820,3);
set local d4.owner_id = :'owner_id';
set local d4.operator_id = :'operator_id';
do $$
declare target uuid := current_setting('d4.owner_id')::uuid;
begin
  if exists(select from public.cms_developers) or not exists(
    select from public.cms_admins a join auth.users u on u.id=a.user_id
    where a.user_id=current_setting('d4.operator_id')::uuid and a.user_id<>target
    and u.email_confirmed_at is not null) then raise exception 'stop transfer'; end if;
  delete from public.cms_admins where user_id=target;
  if not found then raise exception 'owner missing'; end if;
  insert into public.cms_developers(user_id) values(target);
end $$;
notify pgrst,'reload schema';
commit;
```

### D의 운영 검증 계획

승인된 점검 창에서만 수행한다. 각 계정은 별도 세션을 사용한다. 임시 운영진은 승인된 빈자리만 채운다. 게시물 쓰기는 식별 가능한 합성 초안만 사용한다. 회수 시험은 복구 담당자 대기 및 별도 승인 하에 진행한다. 실제 사용자 제거로 자리를 만들지 않는다. 조건 미충족 시 중지한다.

1. 개발자는 본인 user_id 1행, 명부 쓰기 403, 운영진 조회·초안 쓰기 및 양의 bigint RPC 200을 확인한다.
2. 운영진 세 명도 각각 같은 CMS·RPC 결과, 개발자 조회 0행 및 쓰기 403을 확인한다.
3. 기타 인증자는 초안·개발자 0행, 쓰기와 RPC 403/42501을 확인한다.
4. 익명은 공개글만 200, 보호 테이블과 RPC 거부를 확인한다.
5. 개발자 회수 직전 성공한 동일 미만료 JWT로 회수 후 초안 쓰기와 RPC 403/42501을 확인하고 승인된 개발자를 복구한다.
6. 임시 운영진도 같은 방식으로 회수 전후를 비교한다.
7. 정상 발급 후 자연 만료한 JWT로 401을 확인한다. 운영 서명 키를 추출하거나 합성 토큰을 만들지 않는다.
8. 개발자와 운영진 각각 RPC 200 후 POST /logout?scope=local, 해당 세션 0행, 같은 미만료 JWT의 RPC 403/42501(active session required)을 확인한다.

Content-Profile sfc_private 거부(406 PGRST106)도 확인한다. 응답 상태와 건수만 기록한다. 임시 권한 회수, 세션 종료, 합성 초안·이력과 임시 Auth 계정 정리를 승인 범위 내에서 확인한다. 기존 계정·게시물은 유지한다. 실패 시 E로 진행하지 않는다.

**E — 정원 확립.** 실제 운영진을 한 명씩 추가하고 C와 같은 로그인 증빙을 남긴다. 최종 개발자 1명과 운영진 3명, 교집합 0명, 임시 계정 0명과 비회원 거부를 재확인한다.

## 롤백

권한 누출, 운영진 로그인 실패, RPC·정원 이상이면 쓰기를 중지하고 승인된 복구 담당자가 진행한다. 이전 전이라면 개발자 0명과 소유자 운영진 잔류를 확인하고 아래에서 mode를 pre로 둔다. 이전 후에는 소유자와 현 개발자가 일치할 때만 진행한다.

- **R1** 운영진 1~2명이면 개발자 삭제 후 같은 트랜잭션에서 인증된 소유자를 운영진으로 복귀시킨다. 최초 관리자 등록 시각을 명시하고 원본 관리자 행 전체 해시를 대조한다. 불일치하면 커밋하지 않는다.
- **R2** 운영진 3명이면 세 명을 유지한다. 소유자를 추가하지 않고 개발자 권한을 해제한다. 추후 승인된 교체 시점까지 소유자의 Studio 접근은 중단된다.

보호된 작업 디렉터리에서 owner_id와 mode(pre/R1/R2), 이전 직전 확보한 original_created_at 및 original_owner_row_md5를 비공개로 지정한다. 기존 행의 해시는 UTC 및 동일 DateStyle에서 md5(row_to_json(a)::text)로 계산한다. restore-private.sql에는 트랜잭션 제어문이 없어야 한다. MCP는 psql 메타 명령을 제거하고 복구 DDL과 검증을 단일 트랜잭션으로 실행한다. 오류나 검증 불일치 시 즉시 ROLLBACK한다.

```sql
\set ON_ERROR_STOP on
begin;
select pg_advisory_xact_lock(8820,3);
set local d4.owner_id = :'owner_id';
set local d4.mode = :'mode';
set local timezone = 'UTC';
set local datestyle = 'ISO, YMD';
set local d4.original_created_at = :'original_created_at';
set local d4.original_owner_row_md5 = :'original_owner_row_md5';
do $$
declare target uuid := current_setting('d4.owner_id')::uuid;
  n int := (select count(*) from public.cms_admins);
  m text := current_setting('d4.mode');
begin
  if n not between 1 and 3 then raise exception 'invalid count'; end if;
  if m='pre' and not exists(select from public.cms_developers)
    and exists(select from public.cms_admins where user_id=target) then return; end if;
  if not ((m='R1' and n<3) or (m='R2' and n=3)) then raise exception 'wrong case'; end if;
  delete from public.cms_developers where user_id=target;
  if not found then raise exception 'developer mismatch'; end if;
  if m='R1' then
    insert into public.cms_admins(user_id, created_at)
      values(target, current_setting('d4.original_created_at')::timestamptz);
    if (select md5(row_to_json(a)::text) from public.cms_admins a where user_id=target)
       is distinct from current_setting('d4.original_owner_row_md5') then
      raise exception 'original owner row mismatch';
    end if;
  end if;
end $$;
\i restore-private.sql
drop table public.cms_developers;
drop function sfc_private.guard_developer();
notify pgrst,'reload schema';
-- 같은 세션에서 사전 점검 조회문만 다시 실행해 원본과 비교 후 승인 시 커밋
commit;
```

CASCADE를 사용하지 않는다. 적용 전 저장한 함수·ACL·정책·기본 권한·게시물 상태와 비교하고 운영진 로그인, RPC, 개발자 엔드포인트 404를 다시 확인한다.

## 인수인계와 격리 검증

- **Studio** 기수 교체는 빈자리 추가 → 로그인 확인 → 전임자 해제 순서다. 만석이면 잔류자 2명 로그인 확인 후 승인된 전임자 한 명만 먼저 해제한다. 개발자 교체는 별도 승인과 동일 잠금 아래 기존 대상 한 행만 UPDATE하고, 회수는 대상 한 행 DELETE로 처리한다. 기존 계정의 접근 거부와 세션 종료를 확인한다. 고정 예외 계정이나 자동 재등록을 두지 않는다.
- **GitHub·Supabase** 조직·프로젝트 소유권, MFA, 복구 코드, 배포 권한과 키를 별도 이관한다. 전임 접근을 회수하고 필요한 키를 교체한다.
- **가비아·DNS** 등록자, 갱신 결제, MFA와 복구 연락망, 네임서버 및 레코드를 확인하고 전임 권한을 회수한다.

로컬 Docker와 Node 환경에서 `./scripts/verify-d4-developer-role-local-docker.sh`를 실행한다. Storage는 최소 스키마로 정책을 확인하고 실제 파일 작업은 하지 않는다. GoTrue v2.164.0 이미지의 /health는 vunspecified를 반환했다. 만료 시험만 local_synthetic_hs256이다. 고정 [PostgREST 12.2.3](https://github.com/PostgREST/postgrest/blob/v12.2.3/src/PostgREST/Error.hs#L507)은 원복 후 404/42P01을 반환한다. [13.0.0의 PGRST205](https://github.com/PostgREST/postgrest/blob/v13.0.0/src/PostgREST/Error.hs#L265) 일치는 PARTIAL로 표시한다. 테이블 부재와 GET·OPTIONS 404는 별도로 검증한다.
