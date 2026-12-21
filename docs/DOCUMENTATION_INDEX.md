# SFC 문서 탐색 지도 — 2026-12-19

**2026-12-21 최신 진입점:** [D4 승인·진행 상황 및 다음 AI 작업 지침](NEXT_CHAT_HANDOFF.md) — A안 전체 백업, 웹 Codex 제약, #76 병합 확인 및 검증 증거 확보, D4 운영 시험/정리, 후속 개발 확정 사항. [현재 기준선](CURRENT_BASELINE.md)과 [로드맵](V3_ROADMAP.md), [#76](https://github.com/pchjesus/sfc-website/pull/76)을 함께 확인. 운영 완료 표기는 실제 증거 확보 후 갱신.

**2026-12-21 D4 통합 준비 (#73):** #72의 운영 RPC strict 8/8 및 시험 계정 원복은 완료(병합 여부는 live PR 확인). [D4 적용·원복 절차](D4_DEVELOPER_ACTIVATION_RUNBOOK.md) 및 격리 검증 후보 통합. 운영 D4 SQL 및 실제 역할 이전은 NOT RUN. 첫 실제 운영진의 verified Auth·정상 Studio/RPC 접근, 기존 소유자 보존·MFA/복구·백업·롤백 준비와 별도 운영 승인이 필요하다. #72 RPC/검증 도구를 재설치하거나 변경하지 않는다. 최신 통합 HEAD CI 및 Preview QA 확인 후 코드 병합 가능 여부 판정.

**2026-12-21 운영 RPC 완료 (#72):** 병합 전 main `15b18f7`(#74 및 후속 공개 Research 수정 포함). 검증 SQL blob `1616988528a2d05429940b174bca8a0b08ff0190` 운영 설치, 실제 JWT strict 8/8 PASS(실패·부분·미실행 0), 동일 미만료 JWT 권한 회수 및 로그아웃 전후 거부, 실제 자연 만료, private schema 차단, RPC/직접 SQL `27,908,817 bytes` 일치(3/3 DB). 임시 계정·세션·refresh token 0, 기존 관리자 및 Auth 각 1명, 기존 RLS/ACL/DEFAULT PRIVILEGES 보존, 신규 Advisor 경고 0(기존 유출 비밀번호 보호 WARN 1). 소유자 Studio 두 게이지 정상 확인 및 전용 Secret key 폐기·Codex HTTP 시크릿 제거 보고 완료. 공식 Dashboard Usage 수치는 별도 미확인. D4 미적용, #73 별도 검증·승인; 기타 RP-5C·MFA/복구·격리 복원·v3.1~3.4/PERF2·3/H0~H4 유지. 아래 과거 미적용/미검증 상태는 당시 이력이다. [운영 완료 기록](RPC_PRODUCTION_VALIDATION_2026-12-21.md).

**2026-12-20 운영 기준 — v3.0.2/v3.0.3 라이브 (`main` `34595d0`) 및 운영 RPC 적용 준비:** [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) · [운영 RPC Runbook](RPC_PRODUCTION_DEPLOYMENT_RUNBOOK.md) · [현재 기준](CURRENT_BASELINE.md) 우선. PR #69(`379ee5b`)·#70(`7726a9f`, v3.0.2 용량 모니터)·#71(`34595d0`, v3.0.3 Studio 가이드·운영 탭 UI) 모두 `main` 병합·CI·Pages SUCCESS. `sql/sfc-usage-rpc-candidate.sql`은 격리 PG 17.12 + 로컬 GoTrue/PostgREST 서명 JWT 6사례 검증 PASS이나 **운영 DB 미적용·실운영 JWT 6사례 `NOT RUN`**(별도 승인 필요). RP-5C 비관리자 JWT/권한회수/복원·MFA·v3.1~3.4/PERF2·3/H0~H4 계획 유지.

**2026-12-21 운영 기준 — v3.0 공식 출시 및 v3.0.1 통합 완료:** [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) 우선. 기능 기준 main `7dcf56df48ca3857fbf4100cb65402bdb59c348e`, #66/#67/#68 MERGED, #68 최종 후보 CI/Preview SUCCESS, [Pages #50655123530](https://github.com/pchjesus/sfc-website/actions/runs/50655123530) SUCCESS; [병합 후 CI #50655125058](https://github.com/pchjesus/sfc-website/actions/runs/50655125058) SUCCESS. Reader 타이포그래피/부제 분리, 기본 임시 세션의 홈페이지 이동 로그아웃(로그인 유지 선택 시 유지), 공개 7탭/Reader 스크롤 진행선, Studio 계정 관리 용량 안내 적용. 첫 선행 연구 1건 및 PDF 발행 완료. RP-4/L4~L6 수용·발행은 출시 기록 기준; RP-5A/C는 일부 완료, MFA·비관리자 JWT·권한 회수·격리 복원 잔여. 용량 계기판은 설계만 완료, 별도 승인 후 v3.0.2 후보. PERF1 실배포 측정 완료, PERF2/3 v3.1+ 이관. 실제 운영진/교육/모집 등록·사진 컬럼·도메인 선택 별도 승인. 아래 출시 전 기록·SHA·미착수/차단 표기는 당시 이력이며 현황은 본 기준과 live HEAD 우선.

**2026-12-20 v3.0 출시 전 기준선 최신화:** 기준 `main` `dca7f5c` ([CI #50586786174](https://github.com/pchjesus/sfc-website/actions/runs/50586786174) 17종 Playwright SUCCESS, [Pages #50586784773](https://github.com/pchjesus/sfc-website/actions/runs/50586784773) SUCCESS). PR #58(RP-4H2)·#59(RP-4H3)·#60(PERF1)·#61(RP-4H4 선별) **코드 구현·합성 테스트·배포 완료**. 실배포 PERF1 5회 공식 재측정 완료(모바일 Cold LCP `2,544ms`, -59.4%; PERF2/3 v3.1+ 이관). 비공개 `dca7f5c` 격리 RP-4H5 7/7 PASS 보고, **사용자 최종 수용(L5) PENDING**. 출시 차단 잔여: **RP-5A**(공개 가입 차단 FAIL·최초 관리자·MFA·`main` 보호), **RP-5C**(실 3역할 JWT/RLS/Storage/복구 L3 NOT RUN), **RP-6**(L4 권리·L6 발행 NOT RUN). [최신 감사·PERF1 실측](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md) · [RP-4H 현황](RESEARCH_HARNESS_HARDENING_ROADMAP_2026-12-19.md).

**2026-12-19 Boyacto 실자료 추가 발견사항 — 최신 실행 기준:** [Research Harness 출시 전 보완 RP-4H1~H6](RESEARCH_HARNESS_HARDENING_ROADMAP_2026-12-19.md). 이전 #56 자동 검수 보고는 유효한 역사적 증거이나 RP-4 최종 수용을 보류한다. 기존 #54 기준선/세로 막대/muted 및 #55 편집 안전성은 유지·재검증, 신규 결함은 재현 후 최소 수정. 숫자·표·파서 안전, 저자/권리와 검토 근거 보존/발행 게이트를 출시 전 필수로 추가하고 문서 표현·목차·그래프 확장은 선별 시행. 비공개 검수 자료는 저장소/Pages/Actions에 올리지 않는다. RP-5A/C 보안 게이트와 PERF1 우선순위는 유지·병행 가능; 실제 구현 및 운영 변경·공식 발행은 별도 승인. 이 문서 반영은 개발 착수/통과가 아니다.

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 후속 출시 준비 통합:** [Boyacto 선별 통합·검수 기준](LAUNCH_READINESS_INTEGRATION_2026-12-19.md) 우선. 최신 RP-3 main `ae2db0e` 기반으로 People 공개 사진 등록/철회 UX·저장 충돌·파일 확인 기록, Studio TSV/서식/undo, 읽기 전용 공개 권한 감시 및 도메인 URL 일치 도구를 통합한다. 코드 후보와 CI/병합/배포 상태는 live HEAD에서 확인. 실제 photo_url migration/사진 공개, Auth 가입 차단·최초 관리자/MFA, DB/Storage 실권한 및 DNS 변경은 미실행·개별 승인. RP-4 원문/JSON/사용자 시안 수용 및 RP-5A/B/C·L0~L6 유지. 원본 PDF 한정 예외 외 실제 검수 자료 공개 금지.

**2026-12-19 #51/#54 후속 실행 기준:** [RP-3 수정·RP-4 수용 인수인계](RP3_RP4_REVIEW_HANDOFF.md). #51 `a09b7ab` 문서 검수 및 CI SUCCESS, main `670d22c`에 병합; Antigravity의 RP-1/2 7/7 자동 검수 보고는 기록으로 수용하되 비공개 원문/JSON 전수 대조와 사용자 시각 수용은 PENDING. #54는 기준선·비강조 범용 기능 및 리뷰 보완 후보(명시적 기준선 문법, 하위 호환, 축·접근성·편집/저장 회귀); 실제 병합/배포·CI 상태는 live 확인. RP-4 4/4는 Antigravity 보고, 상세 실자료 증거/사용자 통합 시안 검수 대기. 다음 작업은 RP-4 수용 및 RP-5A/B/C 운영 준비(개별 승인), RP-6 발행 별도 승인. 이전 Antigravity 대기 지침은 이 사용자 승인 범위의 검수/수정/병합을 막지 않으며, 추가 개발·운영 변경을 자동 승인하지 않는다.

**정본 우선순위:** 실제 main/PR HEAD·Actions → 최신 출시 기준선과 실행 명세 → 분야별 가이드 → 당시 설계/QA 이력. 날짜가 오래된 "미착수"/"다음 작업"/"NOT RUN"은 당시 기록이며 현재 상태를 대체하지 않는다. 현재 작업은 문서 동기화만. 사용자는 Antigravity에서 #51과 후속 개발을 진행하고, 다른 작업자는 새 요청 전 임의 구현·#51 병합·운영 변경을 하지 않는다.

## 1. 새 작업자가 먼저 읽을 문서

| 문서 | 용도 |
|---|---|
| [AGENTS.md](../AGENTS.md) | 에이전트 작업 규칙·승인 경계 |
| [NEXT_CHAT_HANDOFF.md](NEXT_CHAT_HANDOFF.md) | 최신 작업 조정·인수인계 |
| [V3_LAUNCH_RECORD_2026-12-20.md](V3_LAUNCH_RECORD_2026-12-20.md) | 공식 출시 및 v3.0.1 운영 기록·잔여 검증 |
| [RELEASE_BASELINE_2026-12-19.md](RELEASE_BASELINE_2026-12-19.md) | 운영 구조 및 과거 출시 기준선 |
| [CURRENT_BASELINE.md](CURRENT_BASELINE.md) | 구현·검증 증거 |
| [V3_ROADMAP.md](V3_ROADMAP.md) | v3.0~3.4 통합 방향 |
| [PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md) | RP-1~6 실행/수용 기준, 승인 원본 고정 링크 |
| [RP5_SECURITY_AND_DOMAIN_RUNBOOK.md](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) | RP-5A/B/C, 도메인 D0~D7, 실환경 검증 |
| [V3_RELEASE_PREPARATION.md](V3_RELEASE_PREPARATION.md) | L0~L6 출시 차단 게이트 |
| [CODEX_QA.md](CODEX_QA.md) | 검증·독립 리뷰 규칙 및 이력 |

## 2. 분야별 참고

| 분야 | 문서 |
|---|---|
| 연구/Importer | [파이프라인](RESEARCH_PIPELINE_NEXT_STEPS.md), [RI](RESEARCH_IMPORTER_ROADMAP.md), [RH 실행](RESEARCH_HARNESS_EXECUTION_ROADMAP.md), [RH 세부 설계](RESEARCH_HARNESS_V3_PLAN.md), [RH QA](RESEARCH_HARNESS_QA.md) |
| Studio | [UX](STUDIO_UX_ROADMAP.md), [운영 안내](STUDIO_OPERATOR_GUIDE.md), [용량 관리](STUDIO_CAPACITY_MONITORING.md), [운영 RPC Runbook](RPC_PRODUCTION_DEPLOYMENT_RUNBOOK.md), [운영 완료 기록](RPC_PRODUCTION_VALIDATION_2026-12-21.md), [D4 적용·원복](D4_DEVELOPER_ACTIVATION_RUNBOOK.md), [B+ QA](RH_C_BPLUS_QA.md) |
| 운영 보안 | [계정 생명주기](ADMIN_ACCOUNT_LIFECYCLE.md), [개발자 접근](DEVELOPER_ACCESS_AND_STUDIO_GUIDE.md), [D0~4 QA](DEVELOPER_D0_D4_QA.md), [R4 운영 설계](R4_OPERATIONS_DESIGN.md), [독립 감사](V3_FULL_AUDIT.md) |
| 인수인계/성능 | [H0~4](OWNERSHIP_AND_HANDOVER_ROADMAP.md), [PERF0~4](PERFORMANCE_AND_EFFICIENCY_ROADMAP.md) |
| 공개 UI | [NAV](NAV_DISCOVERY_ROADMAP.md), [People 사진](PEOPLE_PHOTO_PROTECTION_RELEASE.md) |
| 선행 개발 이력 | [R0~8](V3_READINESS_PLAN.md), [P0~4](V3.0_PREPARATION_PLAN.md), [P1 QA](V3.0_P1_QA.md), [Preflight](V3.0_PREFLIGHT.md) |

## 3. 역사적 상태 요약 (2026-12-19 문서 정리 시작 시점)

- main `c131e9401c3d7b4cbfce4bd87601f7cf429a4672`, PR #52 병합, Pages SUCCESS; main QA는 확인 시 진행 중. 전 기준 `bb4a7ae` CI/Pages SUCCESS.
- [Draft PR #51](https://github.com/pchjesus/sfc-website/pull/51) `ee0a0cc`, 두 CI SUCCESS. 실제 RI JSON/HTML과 원문 전수 대조·저장/재열기/undo/복구 및 사용자 검수는 최종 수용 대기. #51의 새 변경은 다음 작업자가 실제 HEAD로 확인.
- GitHub Pages + Supabase 확정, Cloudflare 이전 제외. 운영 정책 읽기 전용 예비 관측과 실제 JWT/권한/복구 검증은 구별. RP-3~6 본 실행, 도메인 설정, 공개 발행 미완료.
- 예전 디자인 시안·모션·Readiness A~G QA·v2.x 보고서 등의 날짜와 당시 증거는 수정하지 않는다. 역사적 기록은 새 기준으로 소급 PASS 처리하지 않는다.
- 승인된 첫 PDF만 별도 공개 reference 브랜치 예외, 변환 JSON/비공개 검수 자료는 계속 비공개. 원본 공개 참고와 홈페이지 공식 발행은 별개.
