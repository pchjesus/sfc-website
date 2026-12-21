# SFC — 다음 채팅 인수인계

> **최신 현황 단일 원본(SSOT):** [`docs/STATUS.md`](STATUS.md)를 확인하세요. 이 파일은 과거 인수인계 이력 보존용이며 새 상태 문단을 중복 복사하지 않습니다.

**D4 종결 완료 (2026-12-21):** [최종 운영 기준](CURRENT_BASELINE.md#d4-status). SQL 설치·역할 이전 및 실제 두 계정 Studio 수용 완료. 소유자 승인으로 전체 논리 덤프/격리 복원, 전용 Secret, 임시 JWT 재시험 면제. 재실행·추가 게이트 금지. #78 닫음, #79 별도 UI 작업 유지. 이제 [후속 범위](V3_ROADMAP.md#next-scope)에 따라 실제 운영진·교육·모집 정보(네이버 폼 링크)와 사용 피드백을 우선하며 Boyacto 신규 제안은 수신 대기. 아래 과거 인수인계 내용보다 이 문단 및 최신 기준선이 우선한다.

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
