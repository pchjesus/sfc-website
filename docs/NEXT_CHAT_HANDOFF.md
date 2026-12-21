# SFC — 다음 채팅 인수인계 (2026-12-21)

## 2026-12-21 최신 실행 인수인계 — D4 승인 완료, 운영 전환 대기

이 항목은 아래의 과거 승인 대기/미등록 상태보다 우선한다. 사용자가 A안 전체 논리 백업, #76 최종 검증 및 조건부 병합·배포, 백업 및 선행 조건 충족 후 D4 운영 SQL·역할 이전·실 JWT 검증·필요시 원복·시험 자료 정리, 최종 기준선/로드맵 최신화를 명시적으로 승인했다. 동일 범위 재승인 요구 금지. 백업 미확보 상태에서 운영 SQL 실행 금지. 다른 AI는 최신 main/PR/Actions 및 실제 운영 상태를 확인하여 진행한다.

### 현재 상태와 증거
- 이전 기능 기준 main `17675a793cbf86143ef222d53b60bfffdaa45d18`; 최신 확인 main `5c840a9ad466247a780f674f3bb9fd4a15e214db` (#76 병합, 14:27 UTC). #72 운영 RPC strict 8/8 완료, #72/#73 병합. RPC 재설치 금지.
- [#76](https://github.com/pchjesus/sfc-website/pull/76) HEAD `960f797ca818abc221a5884d06bb19ca185946c5`: MERGED (2026-12-21 14:27 UTC). [필수 CI](https://github.com/pchjesus/sfc-website/actions/runs/50814512228), [Preview QA](https://github.com/pchjesus/sfc-website/actions/runs/50814512838) SUCCESS. 수정된 Docker 검증기는 CI에 포함되지 않음. 실제 실행 결과는 아직 독립 확인하지 못했으므로 Codex 결과를 확보하고, 없다면 해당 HEAD에서 실행. [병합 후 CI](https://github.com/pchjesus/sfc-website/actions/runs/50822204459)는 조회 시 진행 중, Pages 미확인.
- 기존 main 격리 SQL 14/14, Auth/JWT/REST 8/8, 합성 pg_dump/restore 및 created_at 보존 리허설 PASS 보고. PostgREST 12.2.3의 404/42P01 대 PGRST205는 PARTIAL 유지. 실제 D4 운영 JWT 및 전체 운영 백업 NOT RUN.
- 읽기 전용 운영 확인: Supabase ACTIVE_HEALTHY, PG17.12, Auth/인증/관리자 각 2명, 게시물 1건, Storage 파일 1건, 기존 관리자 판정 정책 22개, private 함수 2개, D4 테이블·guard 미생성, 현재 DB 12,646,067 bytes. 수정 이력 17건 및 첫 운영진 Studio 로그인/용량 조회는 이전 사용자/작업 보고 기준. 최신 Pages 실응답, Dashboard 설정과 전체 ACL 대조는 실행 직전 확인.
- Studio JSON 다운로드는 사용자 완료 보고. PDF 실파일 보관 및 신규 전용 Secret 등록은 사용자 완료 보고 전까지 PENDING. 이전 시험용 Secret 폐기 완료 보고. DB 비밀번호 미확보, 기존 값 재조회 불가, 재설정 보류.

### 웹 Codex 실행 제약 및 사용자 준비
- 사용자는 웹 Codex 사용, HTTP Secret 등록 슬롯 1개라고 보고. 신규 전용 Secret만 `SUPABASE_SECRET_KEY` 이름으로 실제 프로젝트 API 호스트에 제한하여 안전하게 등록한다. 호스트는 기존 프로젝트 설정에서 확인. DB 접속 문자열/비밀번호와 합치거나 채팅·GitHub·로그·artifact에 입력하지 않는다.
- 사용자 즉시 준비는 신규 전용 Secret 등록 및 기존 연구 PDF 다운로드 두 가지. JSON은 완료. DB 비밀번호 재설정 및 프로그램 설치는 당장 요구하지 않는다.
- 실행 담당 AI가 웹 Codex Docker/CLI/DB TCP 연결 및 안전한 자격 증명 경로의 실제 가능성을 먼저 확인한다. HTTP Secret 하나로 PostgreSQL 전체 덤프를 수행할 수 있다고 가정하지 않는다. 불가하면 구체적인 대체 백업 환경과 필요한 사용자 개입을 한꺼번에 보고한다. A안을 임의로 최소 백업으로 변경하지 않는다. #76 격리 검증 등 독립 작업은 먼저 진행한다.
- 신규 Secret은 실제 HTTP 시험과 계정·세션·자료 정리 완료 후 폐기. 비밀 값, 계정 식별자, 백업 원본은 공개 저장소 금지.

### 단일 작업 패키지와 완료 조건
1. #76은 이미 병합되었으므로 중복 병합 금지. 최종 HEAD의 `./scripts/verify-d4-developer-role-local-docker.sh` 실행 증거 확인(없으면 실행), 병합 후 CI/Pages 확인. 기존 검증 재사용.
2. A안 실제 전체 논리 백업: 스키마·데이터·필요한 역할/권한·Auth/Storage 메타데이터 범위 및 제한 확인, 실제 복구 가능성 격리 검증. Studio JSON·PDF 실파일 별도 보존. 기존 관리자 전체 행/created_at, 두 private 함수 정의·소유자·ACL, 정책·기본 ACL·#72 RPC 기준선 및 restore-private.sql 확보. 원본/manifest는 보호된 저장소에 보관. 운영 SQL 전 백업 필수.
3. Dashboard 가입 차단/private schema 비노출/복구 수단 및 계정 기준선 확인, 운영 쓰기 중지. 임시 시험 계정·자연 만료 JWT 준비를 가능한 병행. 승인된 최종 SQL 설치 및 ACL 점검 후 기존 소유자 원자적 개발자 역할 이전. 실제 두 계정 Studio 확인.
4. 운영 JWT/RLS/RPC/정원(최대 3 운영진)/중복/회수/로그아웃/자연 만료/private schema 거부 및 기존 자료 보존 시험. 일반 RLS와 RPC 활성 세션 효과 구분. 심각한 실패시 검증된 원복. 실제 운영진을 시험 위해 제거하지 않음.
5. 임시 권한·계정·세션·refresh token·합성 자료 정리, 모든 관련 HTTP 종료 후 전용 Secret 폐기 및 실행 환경에서 제거. 최종 개발자 1명/운영 관리자 1명/교집합 0, 기존 실제 계정 2명, 기존 글·이력·PDF 보존. 실제 결과 PASS/FAIL/PARTIAL/NOT RUN, 최종 SHA/CI/Pages 및 문서 최신화. MFA 신규 적용, 정기 자동 백업 체계, 도메인, 신규 기능 개발은 이번 범위 밖.

### D4 이후 확정 방향
- Boyacto는 기존 자문 재검토가 아니라 사용자가 앞으로 제공할 **신규 개선안**. 수신 전 작업 보류. 기존 기능 중복 개발 금지.
- 자체 온라인 지원 시스템은 현재 개발하지 않는다. 실제 모집은 네이버 폼 사용, 주소 확정 후 Recruitment에 링크 연결. 서비스 운영 후 필요성이 확인되면 자체 지원 기능 및 개인정보 분리 설계 검토.
- 실제 운영진·교육과정·모집 정보는 자료와 공개 승인 후 반영. 실제 운영 피드백과 결함 우선.
- v3.1 Research Library → v3.2 Editorial Operations → v3.3 Society Identity → v3.4 Public Reach 유지. RI, PERF0~4, H0~H4 및 잔여 RP-5C 유지. MFA/계정 복구 체계/정기 백업은 후속 운영 과제. GitHub Pages + Supabase 유지, Cloudflare 이전 없음.
- 이 문서는 실행 승인 및 진행 상태 기록이며 운영 작업 완료 증거가 아니다. 다음 작업자는 최신 증거를 대조하고 상태를 업데이트한다.


**2026-12-21 D4 통합 준비 (#73):** #72의 운영 RPC strict 8/8 및 시험 계정 원복은 완료(병합 여부는 live PR 확인). [D4 적용·원복 절차](D4_DEVELOPER_ACTIVATION_RUNBOOK.md) 및 격리 검증 후보 통합. 운영 D4 SQL 및 실제 역할 이전은 NOT RUN. 첫 실제 운영진의 verified Auth·정상 Studio/RPC 접근, 기존 소유자 보존·MFA/복구·백업·롤백 준비와 별도 운영 승인이 필요하다. #72 RPC/검증 도구를 재설치하거나 변경하지 않는다. 최신 통합 HEAD CI 및 Preview QA 확인 후 코드 병합 가능 여부 판정.

**2026-12-21 운영 RPC 완료 (#72):** 병합 전 main `15b18f7`(#74 및 후속 공개 Research 수정 포함). 검증 SQL blob `1616988528a2d05429940b174bca8a0b08ff0190` 운영 설치, 실제 JWT strict 8/8 PASS(실패·부분·미실행 0), 동일 미만료 JWT 권한 회수 및 로그아웃 전후 거부, 실제 자연 만료, private schema 차단, RPC/직접 SQL `27,908,817 bytes` 일치(3/3 DB). 임시 계정·세션·refresh token 0, 기존 관리자 및 Auth 각 1명, 기존 RLS/ACL/DEFAULT PRIVILEGES 보존, 신규 Advisor 경고 0(기존 유출 비밀번호 보호 WARN 1). 소유자 Studio 두 게이지 정상 확인 및 전용 Secret key 폐기·Codex HTTP 시크릿 제거 보고 완료. 공식 Dashboard Usage 수치는 별도 미확인. D4 미적용, #73 별도 검증·승인; 기타 RP-5C·MFA/복구·격리 복원·v3.1~3.4/PERF2·3/H0~H4 유지. 아래 과거 미적용/미검증 상태는 당시 이력이다. [운영 완료 기록](RPC_PRODUCTION_VALIDATION_2026-12-21.md).

**2026-12-21 v3.0.3 라이브 (`main` `34595d0`) · PR #72 운영 RPC 최종 안정화 (운영 미적용):** PR #69(`379ee5b`)·PR #70(`7726a9f`, v3.0.2 용량 모니터)·PR #71(`34595d0`, v3.0.3 Studio 빠른 안내·사용 가이드·`운영 · 용량 · 계정` 탭 UI) 병합 및 [CI #50668253512](https://github.com/pchjesus/sfc-website/actions/runs/50668253512)·[Pages #50668252086](https://github.com/pchjesus/sfc-website/actions/runs/50668252086) SUCCESS. PR #72(`feat/v3.0.2-production-rpc-readiness`)에서 ChatGPT 독립 검수 P1-01~03 및 P2 보완 완료(`service_role` 명시적 ACL 회수 + 커밋 전 `aclexplode` fail-closed 검사, `verify-usage-rpc-jwt.mjs` 기본 strict/명시 `--partial`·동일 JWT 사전/사후 상태 전환 증거·타임아웃·리다이렉트 차단·비밀정보 보호 및 11종 단위 테스트, `verify-usage-rpc-local-docker.sh` 운영 `DEFAULT PRIVILEGES` 재현 10종 + 로컬 GoTrue/PostgREST strict 6사례 PASS, [운영 RPC Runbook](RPC_PRODUCTION_DEPLOYMENT_RUNBOOK.md) 15개 적용 전 게이트·대화형 비밀 입력·원복 절차 보강). **운영 SQL 적용 및 실운영 JWT 6사례 시험은 `NOT RUN`**(ChatGPT 재검수 및 사용자 별도 승인 대기). MFA·RP-5C 잔여·백업/격리 복원·v3.1~3.4/PERF2·3/H0~H4 유지.

**2026-12-21 v3.0.2 통합 검증 기준:** #69 문서 PR은 main `379ee5b`에 병합됐다. #70 안정화 후보 `c69494b`의 [필수 CI 17종](https://github.com/pchjesus/sfc-website/actions/runs/50661992970) 및 [Preview QA](https://github.com/pchjesus/sfc-website/actions/runs/50661993051)는 SUCCESS. 수동 용량 조회, 완전/부분/오류 구분, 수정 이력 포함 참조 보호와 읽기 전용 정리 권고를 구현했다. 통합 후보는 별도 CI 및 Pages 배포 확인으로 운영 여부를 판정한다. 운영 RPC 설치 및 실 JWT 6가지 시험은 NOT RUN이며 별도 승인 필요; MFA·RP-5C·백업/복원 잔여 및 v3.1~3.4/PERF2/3 계획 유지. 자동 삭제 없음.

**2026-12-21 운영 기준 — v3.0 공식 출시 및 v3.0.1 통합 완료:** [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) 우선. 기능 기준 main `7dcf56df48ca3857fbf4100cb65402bdb59c348e`, #66/#67/#68 MERGED, #68 최종 후보 CI/Preview SUCCESS, [Pages #50655123530](https://github.com/pchjesus/sfc-website/actions/runs/50655123530) SUCCESS; [병합 후 CI #50655125058](https://github.com/pchjesus/sfc-website/actions/runs/50655125058) SUCCESS. Reader 타이포그래피/부제 분리, 기본 임시 세션의 홈페이지 이동 로그아웃(로그인 유지 선택 시 유지), 공개 7탭/Reader 스크롤 진행선, Studio 계정 관리 용량 안내 적용. 첫 선행 연구 1건 및 PDF 발행 완료. RP-4/L4~L6 수용·발행은 출시 기록 기준; RP-5A/C는 일부 완료, MFA·비관리자 JWT·권한 회수·격리 복원 잔여. 당시 운영본은 용량 안내만 제공했으며 #70 통합 검증은 상단 기준을 따른다. PERF1 실배포 측정 완료, PERF2/3 v3.1+ 이관. 실제 운영진/교육/모집 등록·사진 컬럼·도메인 선택 별도 승인. 아래 출시 전 기록·SHA·미착수/차단 표기는 당시 이력이며 현황은 본 기준과 live HEAD 우선.

## 새 채팅에 붙여 넣을 프롬프트

SFC(Sangmyung Financial Club) 공식 홈페이지 운영·개발을 이어서 진행한다.

- GitHub: `pchjesus/sfc-website` / [운영 홈페이지](https://pchjesus.github.io/sfc-website/) / [Studio](https://pchjesus.github.io/sfc-website/admin.html).
- [첫 공개 연구](https://pchjesus.github.io/sfc-website/#post-3bbac3c1-a7b6-4436-ab49-9058dc47deb5): 창립 전 선행 연구 사례로 SFC 자체 연구 실적과 구분.
- GitHub Pages + Supabase PostgreSQL/Auth/Storage 유지. Cloudflare 이전 없음. 자체 도메인 미확정·선택 사항.
- 기능 기준 `34595d04d460336cd0b2252ed997c65f9928a5b3` (#66~#71 모두 병합·배포); 최신 live main/PR/Actions부터 확인. 기존 R0~R8/RH/RI/NAV/Studio/People/RP-4H/PERF1/v3.0.1~v3.0.3 재개발 금지.

### 먼저 읽을 정본
[AGENTS](../AGENTS.md), [문서 지도](DOCUMENTATION_INDEX.md), [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md), [현재 기준](CURRENT_BASELINE.md), [전체 로드맵](V3_ROADMAP.md), [운영자 안내](STUDIO_OPERATOR_GUIDE.md), [용량 계기판](STUDIO_CAPACITY_MONITORING.md), [운영 RPC Runbook](RPC_PRODUCTION_DEPLOYMENT_RUNBOOK.md), [RP-5 실행 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md), [출시 게이트](V3_RELEASE_PREPARATION.md), [성능](PERFORMANCE_AND_EFFICIENCY_ROADMAP.md), [인수인계](OWNERSHIP_AND_HANDOVER_ROADMAP.md).

### 다음 작업 후보 (사용자 별도 승인)

1. #72 운영 RPC 완료, 재설치 금지. 다음 우선 작업은 #73 D4 최신 main 통합 및 별도 검증. 첫 실제 운영진의 verified Auth 및 Studio 접근 확인 후 별도 승인으로 소유자 Auth를 유지한 developer singleton 역할 이전. MFA/복구, 유출 비밀번호 보호 및 기타 RP-5C는 별도 승인.
2. 운영진/교육과정/모집 실데이터 등록(공개 동의). 사진 업로드 UI는 구현, `photo_url` 운영 migration 미적용. 사진 실제 등록·컬럼 적용 별도 승인; 일괄 NULL/DROP 롤백 금지. 자체 도메인 D0~D7 선택.
3. v3.1 Library/PERF2·3: 실제 수요/측정 근거에 따라 검색·조회·초기화 개선, exact count/서버 페이지네이션 유지. v3.2 서버 검수 강제/감사/격리 복원, v3.3 실제 People 사진, v3.4 SEO/접근성/도메인. RI 0.4 직접 AI 분석은 별도 비용·보안 검토 이후.

### 작업 경계
현재 사이트는 운영 중이다. 문서의 과거 미착수·출시 차단 표기는 당시 기록이며 출시·패치 기록 우선. 실제 운영 변경, 계정 생성/권한, SQL/Storage/DNS, 콘텐츠 발행·삭제는 별도 승인. 실자료는 승인된 첫 공개 PDF/웹 기사 범위 외 공개 저장소/Pages/CI 로그 및 artifact에 업로드하지 않는다. 원본 PDF는 기존 승인 reference 브랜치와 공개 Storage에 한정; 검수 JSON·실명/미승인 자료·비밀키 공개 금지. 기존 RI 0.1 및 #59 로컬 검수 번들 보존, 서버 강제 미구현·직접 API 우회 가능성은 별도 운영 통제. 모의 QA와 실환경 권한 검증 구분, 파일 비공개 전환 ≠ 직접 URL 철회. 최신 main/PR/CI 확인 → 최소 작업 → 별도 PR → 필수 전체 CI → 병합 → Pages SHA 확인. 한국어 반말로 결과와 잔여 작업 보고.
