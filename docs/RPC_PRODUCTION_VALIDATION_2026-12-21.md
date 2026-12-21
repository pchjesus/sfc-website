# SFC PR #72 — 운영 RPC 적용 및 실환경 검증 기록 (2026-12-21 KST)

**운영 RPC 설치 유지 · strict 8/8 PASS · 시험 계정 및 권한 원복 PASS · 소유자 화면/키 정리 확인.** 이 기록은 #72 DB 용량 RPC 범위에 한정하며 전체 CMS RLS/Storage/복원 또는 D4 통과를 의미하지 않는다.

- 운영 적용 승인: 사용자 명시 승인.
- 검증 후보 `3424fa2c640039a76f621d4263a68e7ff179d0df`; 적용 SQL Git blob `1616988528a2d05429940b174bca8a0b08ff0190`. 파일 헤더 UNAPPLIED는 후보 작성 당시 이력이다. 현재 운영은 설치 완료이므로 **재실행 금지**.
- 병합 전 main `15b18f763c58ce7bb870a534f8acc64672b98b3f`. 최신 main 변경은 공개 화면 및 관련 테스트에 한정. PR SQL·검증 코드·Studio 핵심 파일과 충돌 없음.
- 이전 후보 [static/browser CI](https://github.com/pchjesus/sfc-website/actions/runs/50734619321) 및 [Preview QA](https://github.com/pchjesus/sfc-website/actions/runs/50734619283) SUCCESS. 최종 통합 HEAD의 CI/병합/Pages는 실제 PR 및 Actions 상태를 확인한다.

## 적용과 재시도

ChatGPT MCP에서 운영 PG 17.12, postgres 소유자, pg_read_all_stats 및 auth.sessions 가시성, 관리자 정원, 기존 함수/정책/기본 ACL, 전체 3개 DB 집계 확인. Codex는 실제 Auth 및 private schema HTTP 406/PGRST106 확인. 임시 A/B 관리자와 N 비관리자를 사용, 자연 만료 토큰의 만료 전 Auth 200 증거 확보.

첫 설치 후 인계 중 활성 JWT 만료로 시험 미실행(BLOCKED, SQL 결함으로 판정하지 않음). 신규 두 함수만 제거, schema reload 및 Codex HTTP 404/PGRST202 확인. 기존 자연 만료 증거 보존. 재설치 직후 활성 JWT를 발급하는 순서로 변경.

- 21:45:38 고정 SQL 재설치, ACL 및 DB 측정 확인.
- 21:48:21 B 관리자 행만 제거, Auth 사용자와 세션 유지.
- 21:49:14 Codex 실제 운영 strict 완료.
- 21:51:14 A 관리자 행 제거, 기존 관리자 기준선 일치.
- 21:55:10 독립 재조회에서 임시 사용자·세션·refresh token 모두 0, 기존 관리자/Auth 각각 1명.

운영 MCP migration 기록에는 최초 설치, 원복, 재설치 이력이 남는다. 기존 테이블·RLS·DEFAULT PRIVILEGES 변경 없음.

## 실제 HTTP 시험

[Codex 비식별 공개 증거](https://github.com/pchjesus/sfc-website/pull/72#issuecomment-7912599387) 및 완료 보고 기준:

| 항목 | 결과 |
| --- | --- |
| 익명 | 401/42501 |
| 인증 비관리자 | 403/42501 |
| 정상 관리자 | 200, 양의 bigint |
| 권한 회수 | 동일 미만료 JWT 200 → 403/42501, Auth 200 유지 |
| 자연 만료 | 실제 발급 JWT 만료 전 Auth 200, 만료 후 401/PGRST303 |
| 로그아웃 | 동일 미만료 JWT 200 → 403/42501, 해당 세션 종료 및 별도 정상 관리자 세션 유지 |
| private schema | 406/PGRST106 |
| 직접 SQL 비교 | RPC 27,908,817 B = 직접 SQL 27,908,817 B, 차이 0 B |

`MODE=strict GATE=PASS PASS=8 PARTIAL=0 FAIL=0 NOT_RUN=0 TOTAL=8`, exit 0. 단위 테스트 11/11 PASS 보고. ChatGPT는 HTTP를 독립 재실행하지 않았으며 Codex 기록을 대조하고 실제 운영 SQL 상태를 독립 확인했다.

## 최종 운영 기준선

| 항목 | 관측 결과 |
| --- | --- |
| 두 RPC | 설치 유지, postgres 소유, bigint, 빈 search_path |
| public wrapper / private helper | SECURITY INVOKER / SECURITY DEFINER |
| 명시적 EXECUTE | postgres 및 authenticated만; anon/service_role 유효 실행 차단, PUBLIC 명시 권한 없음 |
| 기존 관리자 | 등록 행 전체 기준선 일치, 1명 |
| Auth | 기존 사용자 1명, 임시 계정 0·세션 0·refresh token 0 |
| 기존 관리자 함수, RLS 및 ACL | 최초 기준선 불변(관리자 판정 참조 정책 22개) |
| DB | 27,908,817 B, 3/3 DB (2026-12-21 21:55 KST) |
| Storage | sfc-media 1개, 833,853 B |
| Advisor | 기존 auth_leaked_password_protection WARN 1건, 신규 0 |
| Studio | 소유자 두 원형 게이지 정상 확인 보고(독립 인증 브라우저 검증 아님) |
| 자격 증명 | 소유자 시험 전용 Secret key 폐기 및 Codex HTTP 시크릿 제거 보고(독립 키 목록 확인 아님) |
| 공식 Dashboard Usage | 수치 NOT RUN; 클러스터/객체 실측과 공식 조직/기간·디스크 지표 구분 |

## 후속 작업

- 운영 SQL 재설치 불필요. [Runbook](RPC_PRODUCTION_DEPLOYMENT_RUNBOOK.md)은 향후 별도 승인된 재설치·검증·롤백용으로 보존.
- #73 D4 미적용. 최신 main 통합 및 별도 CI, 첫 실제 운영진 verified Auth 및 정상 접근 확인 이후 별도 승인으로 기존 소유자 Auth를 유지한 원자적 developer singleton 이전. 기존 마지막 관리자 보호 유지. 임시 계정을 실제 운영진으로 전환하지 않는다.
- 일반 CMS/Storage 비관리자·회수·비공개·예약·휴지통·수정 이력·격리 복원 등 RP-5C 잔여, MFA·복구 및 기존 유출 비밀번호 보호 경고는 별도 승인.
- 비밀정보, 실제 사용자 식별자, 원문 JWT·개별 해시·비밀번호·키·비공개 검증 자료 공개 금지.
