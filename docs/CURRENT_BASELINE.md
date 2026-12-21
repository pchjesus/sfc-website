# SFC — 현재 구현 및 검증 기준선

> **최신 현황 단일 원본(SSOT):** [`docs/STATUS.md`](STATUS.md)를 확인하세요. 이 파일은 세부 기준선·이력 보존용이며 새 상태 문단을 중복 복사하지 않습니다.

<a id="d4-status"></a>
## D4 운영 활성화 완료 — 2026-12-21 KST

**종결: PASS (소유자 승인 최소 절차).** 기능 기준 main `d238a47` (#72·#73·#76·#77 병합). 승인된 `sql/sfc-developer-access.sql` (blob `065f344fb9772b0d48c66637a4b6c672b61efcca`) 설치와 최초 소유자의 독립 개발자 이전을 단일 트랜잭션으로 완료했다. 기존 #72 RPC 재설치 금지.

- 운영 DB 확인: 개발자 1/1, 운영 관리자 1/3, 교집합 0, 기존 Auth 2명, 게시물 1건, 수정 이력 17건, Storage PDF 1건(833,853 bytes 메타데이터), 기존 정책 22개. 게시물·이력·Storage 메타데이터와 RPC 정의/ACL 변경 전후 해시 일치. 기존 작성자 및 잔류 관리자 행 보존. PDF 실파일 재다운로드 시험은 미실행.
- 개발자 RLS 활성, 테이블 ACL 소유자 전용, authenticated는 본인 user_id SELECT 및 helper EXECUTE만 허용; guard EXECUTE와 anon/service_role 접근 거부 확인. 신규 Security Advisor 경고 0, 기존 leaked-password WARN 1 유지.
- **실사용 수용 완료:** 소유자가 실제 두 계정 Studio 확인 완료 보고(개발자 탭·용량 정상, 운영진 Developer 탭 비노출·편집·용량 정상).
- 소유자 결정으로 기존 Studio JSON과 로컬 PDF 보관을 대체 백업으로 승인. 운영 전체 pg_dump/격리 복원, 신규 전용 Secret, 임시 계정·실 HTTP JWT 재시험·자연 만료 대기는 **미실행/공식 면제**, PASS로 기록하지 않는다. 기존 PG17.12 A14/14·B8/8, #76 원복 행 보존 및 #72 실 RPC8/8 검증 재사용. 오류 코드 차이 PARTIAL 유지.
- #78 CLOSED(중복), #79 별도 UI 작업 변경 없음. D4 재개/재설치/추가 게이트 금지. 향후 서비스 규모·실제 위험에 맞춰 검증하며 소유자 별도 요청 없이 전체 복원 리허설·임시 JWT 시험을 자동 요구하지 않는다. MFA/정기 백업/계정 복구는 후속 과제. [후속 개발 범위](V3_ROADMAP.md#next-scope) 우선.

아래 과거 D4 미적용·백업 차단·승인 대기 표기는 당시 이력이며 현재 상태가 아니다.

**2026-12-21 D4 통합 준비 (#73):** #72의 운영 RPC strict 8/8 및 시험 계정 원복은 완료(병합 여부는 live PR 확인). [D4 적용·원복 절차](D4_DEVELOPER_ACTIVATION_RUNBOOK.md) 및 격리 검증 후보 통합. 운영 D4 SQL 및 실제 역할 이전은 NOT RUN. 첫 실제 운영진의 verified Auth·정상 Studio/RPC 접근, 기존 소유자 보존·MFA/복구·백업·롤백 준비와 별도 운영 승인이 필요하다. #72 RPC/검증 도구를 재설치하거나 변경하지 않는다. 최신 통합 HEAD CI 및 Preview QA 확인 후 코드 병합 가능 여부 판정.

**2026-12-21 운영 RPC 완료 (#72):** 병합 전 main `15b18f7`(#74 및 후속 공개 Research 수정 포함). 검증 SQL blob `1616988528a2d05429940b174bca8a0b08ff0190` 운영 설치, 실제 JWT strict 8/8 PASS(실패·부분·미실행 0), 동일 미만료 JWT 권한 회수 및 로그아웃 전후 거부, 실제 자연 만료, private schema 차단, RPC/직접 SQL `27,908,817 bytes` 일치(3/3 DB). 임시 계정·세션·refresh token 0, 기존 관리자 및 Auth 각 1명, 기존 RLS/ACL/DEFAULT PRIVILEGES 보존, 신규 Advisor 경고 0(기존 유출 비밀번호 보호 WARN 1). 소유자 Studio 두 게이지 정상 확인 및 전용 Secret key 폐기·Codex HTTP 시크릿 제거 보고 완료. 공식 Dashboard Usage 수치는 별도 미확인. D4 미적용, #73 별도 검증·승인; 기타 RP-5C·MFA/복구·격리 복원·v3.1~3.4/PERF2·3/H0~H4 유지. 아래 과거 미적용/미검증 상태는 당시 이력이다. [운영 완료 기록](RPC_PRODUCTION_VALIDATION_2026-12-21.md).

**2026-12-21 v3.0.3 라이브 (`main` `34595d0`) · PR #72 운영 RPC 최종 안정화 (운영 미적용):** PR #69(`379ee5b`)·PR #70(`7726a9f`, v3.0.2 용량 모니터)·PR #71(`34595d0`, v3.0.3 Studio 빠른 안내·사용 가이드·`운영 · 용량 · 계정` 탭 개편) 병합 및 [main CI #50668253512](https://github.com/pchjesus/sfc-website/actions/runs/50668253512)·[Pages #50668252086](https://github.com/pchjesus/sfc-website/actions/runs/50668252086) SUCCESS. PR #72(`feat/v3.0.2-production-rpc-readiness`)에서 ChatGPT 독립 검수 P1-01~03 및 P2 반영 완료: `sql/sfc-usage-rpc-candidate.sql`에 `service_role` 명시적 ACL 회수 및 커밋 전 `aclexplode(proacl)` fail-closed 검사 추가(기존 `DEFAULT PRIVILEGES`·RLS·프런트엔드 4종 무변경), `scripts/verify-usage-rpc-jwt.mjs`에 기본 strict/명시 `--partial` 종료 정책·동일 JWT 사전/사후 상태 전환 증거(`--record-pre-state`)·타임아웃·리다이렉트 차단·비밀정보 미출력 구현 및 11종 단위 테스트(`tests/verify-usage-rpc-jwt-unit.mjs`) `npm test` 편입, `scripts/verify-usage-rpc-local-docker.sh`(`postgres:17.12-alpine` + `supabase/gotrue:v2.164.0` + `postgrest/postgrest:v12.2.3`, `127.0.0.1` 전용·난수 자격증명)에서 운영 `DEFAULT PRIVILEGES` 재현 10종 + strict 6사례(권한 회수·로그아웃 전후 동일 JWT 전환 포함) + 경계 3종 + 롤백 캐시 초기화 PASS. 독립 읽기 전용 운영 기준선(PG 17.12, 클러스터 27,867,857 B / 현재 DB 12,596,915 B / `sfc-media` 1건 833,853 B / 기존 `auth_leaked_password_protection` WARN 1건 / 관리자 1명)과 15개 적용 전 게이트를 [운영 RPC Runbook](RPC_PRODUCTION_DEPLOYMENT_RUNBOOK.md)에 반영. **운영 SQL 적용 및 실운영 JWT 6사례 시험은 `NOT RUN`**(재검수·별도 승인 대기); MFA·RP-5C 잔여·백업/격리 복원·v3.1~3.4/PERF2·3/H0~H4 유지.

**2026-12-21 v3.0.2 통합 검증 기준:** #69 문서 PR은 main `379ee5b`에 병합됐다. #70 안정화 후보 `c69494b`의 [필수 CI 17종](https://github.com/pchjesus/sfc-website/actions/runs/50661992970) 및 [Preview QA](https://github.com/pchjesus/sfc-website/actions/runs/50661993051)는 SUCCESS. 수동 용량 조회, 완전/부분/오류 구분, 수정 이력 포함 참조 보호와 읽기 전용 정리 권고를 구현했다. 통합 후보는 별도 CI 및 Pages 배포 확인으로 운영 여부를 판정한다. 운영 RPC 설치 및 실 JWT 6가지 시험은 NOT RUN이며 별도 승인 필요; MFA·RP-5C·백업/복원 잔여 및 v3.1~3.4/PERF2/3 계획 유지. 자동 삭제 없음.

**2026-12-21 운영 기준 — v3.0 공식 출시 및 v3.0.1 통합 완료:** [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) 우선. 기능 기준 main `7dcf56df48ca3857fbf4100cb65402bdb59c348e`, #66/#67/#68 MERGED, #68 최종 후보 CI/Preview SUCCESS, [Pages #50655123530](https://github.com/pchjesus/sfc-website/actions/runs/50655123530) SUCCESS; [병합 후 CI #50655125058](https://github.com/pchjesus/sfc-website/actions/runs/50655125058) SUCCESS. Reader 타이포그래피/부제 분리, 기본 임시 세션의 홈페이지 이동 로그아웃(로그인 유지 선택 시 유지), 공개 7탭/Reader 스크롤 진행선, Studio 계정 관리 용량 안내 적용. 첫 선행 연구 1건 및 PDF 발행 완료. RP-4/L4~L6 수용·발행은 출시 기록 기준; RP-5A/C는 일부 완료, MFA·비관리자 JWT·권한 회수·격리 복원 잔여. 당시 운영본은 용량 안내만 제공했으며 #70 통합 검증은 상단 기준을 따른다. PERF1 실배포 측정 완료, PERF2/3 v3.1+ 이관. 실제 운영진/교육/모집 등록·사진 컬럼·도메인 선택 별도 승인. 아래 출시 전 기록·SHA·미착수/차단 표기는 당시 이력이며 현황은 본 기준과 live HEAD 우선.

**2026-12-20 v3.0 공식 출시 완료 (`main` `c45e3de`):** PR #58~#65 병합·Pages 배포(`#50643527018`) SUCCESS, 첫 창립 전 선행 연구 공식 발행 및 실운영 익명 현장 검증 6/6 PASS. 상세 증거 및 후속 과제(MFA, 비관리자 JWT 보완, v3.0.1 Reader 타이포그래피, v3.1~3.4)는 [v3.0 공식 출시 기록](V3_LAUNCH_RECORD_2026-12-20.md) 참조.

**2026-12-20 v3.0 출시 전 기준선 최신화:** `main` `dca7f5c25c74e4cdc4d26a63cb3caaec2c914b21` ([CI #50586786174](https://github.com/pchjesus/sfc-website/actions/runs/50586786174) `qa`+`browser` 17종 Playwright SUCCESS, [Pages #50586784773](https://github.com/pchjesus/sfc-website/actions/runs/50586784773) SUCCESS). PR #58(RP-4H2)·#59(RP-4H3)·#60(PERF1)·#61(RP-4H4 선별) **코드 구현·합성 테스트·배포 완료**. 실배포 Pages 5회 공식 재측정 완료(모바일 Cold LCP `6,272ms` → `2,544ms` -59.4%, Desktop Cold LCP `428ms`; PERF2/3 v3.1+ 이관). 비공개 `dca7f5c` 격리 RP-4H5 7/7 PASS 보고 — **사용자 최종 수용(L5) PENDING**. 운영 보안 설정(RP-5A: 공개 가입 차단 `FAIL`, 최초 관리자·MFA, `main` 보호), 실환경 3역할 JWT/RLS/Storage(RP-5C/L3), 권리 확정(L4) 및 공식 발행(RP-6/L6)은 **NOT RUN**.

**2026-12-19 Boyacto 실자료 추가 발견사항 — 최신 실행 기준:** [Research Harness 출시 전 보완 RP-4H1~H6](RESEARCH_HARNESS_HARDENING_ROADMAP_2026-12-19.md). 이전 #56 자동 검수 보고는 유효한 역사적 증거이나 RP-4 최종 수용을 보류한다. 기존 #54 기준선/세로 막대/muted 및 #55 편집 안전성은 유지·재검증, 신규 결함은 재현 후 최소 수정. 숫자·표·파서 안전, 저자/권리와 검토 근거 보존/발행 게이트를 출시 전 필수로 추가하고 문서 표현·목차·그래프 확장은 선별 시행. 비공개 검수 자료는 저장소/Pages/Actions에 올리지 않는다. RP-5A/C 보안 게이트와 PERF1 우선순위는 유지·병행 가능; 실제 구현 및 운영 변경·공식 발행은 별도 승인. 이 문서 반영은 개발 착수/통과가 아니다.

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 후속 출시 준비 통합:** [Boyacto 선별 통합·검수 기준](LAUNCH_READINESS_INTEGRATION_2026-12-19.md) 우선. 최신 RP-3 main `ae2db0e` 기반으로 People 공개 사진 등록/철회 UX·저장 충돌·파일 확인 기록, Studio TSV/서식/undo, 읽기 전용 공개 권한 감시 및 도메인 URL 일치 도구를 통합한다. 코드 후보와 CI/병합/배포 상태는 live HEAD에서 확인. 실제 photo_url migration/사진 공개, Auth 가입 차단·최초 관리자/MFA, DB/Storage 실권한 및 DNS 변경은 미실행·개별 승인. RP-4 원문/JSON/사용자 시안 수용 및 RP-5A/B/C·L0~L6 유지. 원본 PDF 한정 예외 외 실제 검수 자료 공개 금지.

**2026-12-19 #51/#54 후속 실행 기준:** [RP-3 수정·RP-4 수용 인수인계](RP3_RP4_REVIEW_HANDOFF.md). #51 `a09b7ab` 문서 검수 및 CI SUCCESS, main `670d22c`에 병합; Antigravity의 RP-1/2 7/7 자동 검수 보고는 기록으로 수용하되 비공개 원문/JSON 전수 대조와 사용자 시각 수용은 PENDING. #54는 기준선·비강조 범용 기능 및 리뷰 보완 후보(명시적 기준선 문법, 하위 호환, 축·접근성·편집/저장 회귀); 실제 병합/배포·CI 상태는 live 확인. RP-4 4/4는 Antigravity 보고, 상세 실자료 증거/사용자 통합 시안 검수 대기. 다음 작업은 RP-4 수용 및 RP-5A/B/C 운영 준비(개별 승인), RP-6 발행 별도 승인. 이전 Antigravity 대기 지침은 이 사용자 승인 범위의 검수/수정/병합을 막지 않으며, 추가 개발·운영 변경을 자동 승인하지 않는다.

**2026-12-19 문서 동기화 기준:** 직전 문서 PR #52 main `c131e9401c3d7b4cbfce4bd87601f7cf429a4672`, [Pages](https://github.com/pchjesus/sfc-website/actions/runs/50455074787) SUCCESS, [main QA](https://github.com/pchjesus/sfc-website/actions/runs/50455075847)는 조회 시 진행 중. #51 `ee0a0cc` Draft 및 두 CI SUCCESS. 사용자가 Antigravity에서 보완/후속 개발 중이므로 이번에는 문서만 정비하고 추가 구현·병합·운영 변경을 하지 않는다. [문서 지도](DOCUMENTATION_INDEX.md).

**2026-12-19 후속 기준 — 보안 자문·실자료 진행 최신화:** [RP-5 운영 보안·도메인 실행 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) 우선 적용. main `bb4a7ae` CI/Pages SUCCESS, Draft [#51](https://github.com/pchjesus/sfc-website/pull/51) `ee0a0cc` CI/preview SUCCESS, RP-1/2 자동 검수 보고 완료·최종 수용 대기(비공개 JSON/화면·원문 대조·저장 복구 확인 필요). 운영 DB 읽기 전용 예비 확인: CMS RLS 6/6, Auth/관리자/게시물/미디어 0, sfc-media public, photo_url 없음, 보안 advisor warning 이상 0. main 보호/Rulesets 없음. 자문상 공개 가입 활성은 독립 미확인. RP-5A(가입·MFA·초대/allowlist·main 보호·파일 정책), RP-5B(H0/PERF0), RP-5C(실 JWT/RLS/Storage/복구·독립 보안), 선택적 H1/H2-D(도메인)를 구분. 운영 설정 및 도메인 변경, 실제 발행·PR #51 병합은 이 문서 승인 범위 밖.

**2026-12-19 후속 승인 — 원본 참고자료 예외:** 사용자 공개 저장소 등록 승인에 따라 첫 번째 16페이지 최종 결과보고서 1부만 [GitHub 참고 원본 PDF](https://github.com/pchjesus/sfc-website/blob/a21cde97798466f6988f26ae63b88aa9eac0c01e/reference/research/study-sangsaeng-plus-final-report.pdf)에 보관한다. 브랜치 `reference/pre-foundation-report`, 경로 `reference/research/study-sangsaeng-plus-final-report.pdf`, 원본 Git blob `2a5014353093058eb1bc590e5430e3ef5769b1c2`, SHA-256 `62fd387ef8cb1f86005f5653ead51174dbb011204a083650d57615edc64e5388` (833,853 bytes). 이 파일은 공개 저장소에서 접근 가능하나 Pages 배포 브랜치 main에는 넣지 않는다. 기존 비공개 원본 금지 규칙의 **이 파일 한정 예외**이며, 다른 제출본·검수 JSON·개인정보·미승인 자료는 여전히 공개 금지. 공식 홈페이지 Research 발행, Supabase 등록, L0~L6 및 공동저자/프로그램 권리 확인은 별개이며 RP 구현 착수도 미승인. 다음 작업자는 위 고정 링크에서 원본을 얻어 해시를 확인할 수 있다.

**2026-12-19 후속 결정:** 실제 동일 연구의 두 PDF 판본을 비공개로 수령했다. 첫 콘텐츠는 SFC 창립 전 스터디상생플러스 선행 연구 사례이며 SFC 자체 연구 실적과 구별한다. [RP-1~RP-6 실행 명세](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md)가 향후 변환·검수·공개 순서의 정본이다. v3.0은 L0~L6를 충족한 선행 연구 공개 및 홈페이지 정식 출시로 정의한다. 실제 자체 연구는 학회 활동 이후 별도 발행한다. 이 문서는 계획 승인만 의미하며 RP-1~RP-6 착수·운영 변경·공개 권리/발행 승인은 아직 아니다.

PR #48 이후 main `f0149c0e5133133f8125f925f163ec98292ccb1f`의 [CI](https://github.com/pchjesus/sfc-website/actions/runs/50440909283) 및 [Pages](https://github.com/pchjesus/sfc-website/actions/runs/50440908106) SUCCESS, #35/#44 종료 확인. 본 후속 문서 PR의 HEAD/검증 결과는 실제 병합 및 Actions에서 확인한다.

**최신 기준선: 2026-12-19 (KST)**. 확인된 이번 문서 정리 전 `main`은 **`f86b2ac3f913b7cccb95a7cac0e31d674bd5f94c`**. [main QA](https://github.com/pchjesus/sfc-website/actions/runs/50438400077) **SUCCESS** / [GitHub Pages 배포](https://github.com/pchjesus/sfc-website/actions/runs/50438398969) **SUCCESS** (둘 다 해당 SHA). 이번 문서 PR의 새 SHA/사후 QA는 병합 후 기록으로 확인한다.

**운영 방식 확정:** GitHub Pages 프런트엔드·배포 유지, Supabase PostgreSQL/Authentication/Storage에 CMS 메타데이터·권한·승인된 PDF·인물 사진을 관리. Cloudflare 호스팅 이전은 제외. `www.sfc-research.co.kr`은 구매·연결 전 후보. [운영 및 출시 상태 정본](RELEASE_BASELINE_2026-12-19.md) 참조.

**구현:** R0–R8, RH-A–RH-F Research Harness 코드, NAV-0–NAV-10, [Studio B++ #45](https://github.com/pchjesus/sfc-website/pull/45) (표 행/열 강조·그래프 가로/세로·실시간 미리보기·JSON), [People UI #47](https://github.com/pchjesus/sfc-website/pull/47) (약력 목록·사진 억제 UI/조회 호환)까지 코드/모의 QA/Pages 완료. 원형 #46은 #47로 대체 후 종료. **실제 사진 DB migration·원본 저장/게시, 첫 연구보고서 수치/저작권 검증·공식 발행, 실제 관리자·비인가 JWT/RLS/Storage 검증, 독립 보안 리뷰는 완료 아님.**

아래 2026-12-02/04 섹션의 당시 HEAD·'다음 할 일'·PR 준비중 기록은 **역사적 이력**이고, 현재 계획/상태의 근거로 단독 사용하지 않는다. [통합 로드맵](V3_ROADMAP.md) · [출시 게이트](V3_RELEASE_PREPARATION.md).

## 2026-12-02 디자인 및 정비 상태

- PR #23 사진 및 PR #24 학회 명칭/우측 히어로 서명 유지. 소유자가 현재 디자인 유지 및 롤백하지 않기로 확정. 향후 장애 대응은 선별적 수정/복구 원칙.
- PR #24 최종 Actions 46671533129, 46671533130 SUCCESS. 실제 Pages 응답 외부 조회 불가.
- PR #22 검증 후보 `d12c9ecf251d41000f5acea4e7af8520b151ebee` → 병합 `2887fb12e987c5922f498e84d872605ce92bb5fa` (후보와 병합본 파일 차이 0). [후보 QA 46673125221](https://github.com/pchjesus/sfc-website/actions/runs/46673125221): 64+11+13+12=100 mock PASS. [Preview QA 46673125085](https://github.com/pchjesus/sfc-website/actions/runs/46673125085): 최초 Ubuntu 글꼴 의존성 다운로드 실패, 재실행 SUCCESS 및 모션 영상/스크린샷 생성. [Codex 1차](https://github.com/pchjesus/sfc-website/pull/22#issuecomment-7315115211)·[2차](https://github.com/pchjesus/sfc-website/pull/22#issuecomment-7315276414): 동일 후보 일반 코드 리뷰 발견사항 없음; 별도 보안 리뷰 완료 미확인. [병합 후 QA 46675770037](https://github.com/pchjesus/sfc-website/actions/runs/46675770037): static/browser SUCCESS. [Pages 46675766189](https://github.com/pchjesus/sfc-website/actions/runs/46675766189): build/deploy SUCCESS, 외부 실제 HTTP 응답 독립 확인 불가. 실제 Auth/JWT/RLS/Storage 및 미디어 복원 NOT RUN.
- 실제 보고서/운영 변경 없음. H0~H4 문서 계획 승인, 실제 작업 및 이관 미착수. PR #25 문서 병합 `c919af047004df161c1ca13c20f65714d5251d78`, [병합 후 QA](https://github.com/pchjesus/sfc-website/actions/runs/46698772663) 및 [Pages](https://github.com/pchjesus/sfc-website/actions/runs/46698770471) SUCCESS; 소스 변경 없음.
- PERF0~PERF4 문서 계획 승인. [성능·경량화 로드맵](PERFORMANCE_AND_EFFICIENCY_ROADMAP.md)의 사전 소스 인벤토리(공개 HTML/CSS/JS 300,205 bytes, Studio 198,168 bytes; 비압축, 외부 리소스 제외)는 실측 성능이나 PERF0 완료를 뜻하지 않음. 모든 PERF 단계 미착수. 보고서 수령 또는 12월 9일 자문 후 실행 범위 재확정.

## 과거 상태 (2026-11~12 초기 개발 스냅샷; 최신 상단 기준 우선)

| 영역 | 코드 반영 상태 | 검증/제약 |
|---|---|---|
| 공개 홈페이지 | v2.8.4 디자인/모션 및 7탭, 연구 목록/Reader/공개 모집 양식 기능 유지 | 모의 회귀 통과. 실제 자료 및 Pages 최신 URL 미확인 |
| P0/P1 | 계정+작업 ID별 sessionStorage 복구, 안정된 신규 글 ID, CAS, 자동/수동 저장, 파일 가드 | 탭 종료·파일 bytes 복구 없음, 충돌 수동 비교, 공개 URL 잔존, 실제 backend 미검증 |
| P2/S1 | 제목/목록 툴바, 글자 수, 검색/유형/정렬, 집중 모드, sticky 저장, 모바일 폭 preview, B안 로그인 | R1 공용 의미 렌더러/TOC, 서식 전용 undo/redo, 읽기 전용 충돌 비교 구현; 완전한 화면 배치 일치, 자동 병합 및 상세 검수 미완료 |
| P3/RI | schema 0.1, 유형별 외부 AI 분석 지침, JSON 파일/붙여넣기, 안전 검증, 원문 근거/누락·단위/기간 경고, 필드별 선택·검토 JSON export, 신규 draft 적용 후 첫 수동저장 | 분석 자체는 외부 AI; evidence는 작업 중 표시만, 영구 저장/실제 원문 검증/API 없음 |
| P4 | PR #11의 합성 통합 회귀 검증 및 병합 | 71 mock 시나리오 통과; 모든 원래 P2/P4 계획을 완전 구현했다는 뜻 아님 |
| D0/D1/D2/D3.1 | 개발자 1명/운영 관리자 3명 분리 SQL 후보, 역할 조회/전용 탭, 진단 JSON, 7개 Studio 탭 개선, 이메일 CTA 48px 정렬 | PR #13 병합, 82 mock 시나리오 통과. D1 SQL 미적용, D4 실제 개발자 활성화 미실행 |
| R0/R1 | 세션 전환 격리·지연 응답 가드, 공용 Reader, 비교·복제·서식 undo/redo, 공지/활동 템플릿 | 87 mock 시나리오 통과. 이미 전송된 서버 쓰기는 완료될 수 있음; 구조화 미저장 복구 및 실제 Auth/RLS/Storage 미검증 |
| 운영 관리 | 기존 Auth 계정 allowlist 추가/해제, 최대 3명, 본인/마지막 해제 제한, 사이트/모집 CAS, People/Activities 검색·필터, 모집 일정·파일 상태 preview, JSON 백업 | 초대/계정 생성·MFA/회수 실제 검증 없음, People/Activities CAS 없음, v1/v2 백업 구조·체크섬 검증 구현, 실제 미디어 백업·복원 없음 |
| 공개 Reach | root canonical/OG, robots, root sitemap, 기본 hash/query 탐색, 합성 전용 보고서 SEO 생성기, 키보드 skip/PDF 포커스 | 실제 개별 연구 SEO/slug 배포, 전체 접근성/현장 성능 검증 미완료 |
| 계정 및 실제 데이터 | 2026-11-28 읽기 전용 조회: Auth 0, 승인 관리자 0, developer table 없음, 게시글/인물/세션/미디어 0 | 조회 시점 수치, 이후 상태 추정 금지. 계정 생성과 migration 적용 보류 |

## 정확한 QA 증거

- P0~P4: PR [#11](https://github.com/pchjesus/sfc-website/pull/11), main `bd790c5ee49c40ccddd302cd0c3c4fc86ea1942f`. [Run 45789078026](https://github.com/pchjesus/sfc-website/actions/runs/45789078026): 40+8+11+12=71 mock browser scenarios; npm tests PASS. Codex reviewed `6e89b0e`, no additional findings; final copy-only B change `013535e8`. 
- D3.1: PR [#13](https://github.com/pchjesus/sfc-website/pull/13), code `361822bec224b44b81b63f2677a304ccab838e21`; [run 45810406204](https://github.com/pchjesus/sfc-website/actions/runs/45810406204) static/npm/browser SUCCESS: 51+8+11+12=82 scenarios; CTA alignment at 360/390/768/1440px. [Preview QA 45810406290](https://github.com/pchjesus/sfc-website/actions/runs/45810406290) SUCCESS. [Codex receipt](https://github.com/pchjesus/sfc-website/pull/13#issuecomment-7190752343): no major issues reported. Separate security review not run.
- Final candidate `a2128de2b624b5d91732ff48e329975fa44b01d0` differs from 361822b only in documentation. [Run 45810509276](https://github.com/pchjesus/sfc-website/actions/runs/45810509276) and [preview 45810509332](https://github.com/pchjesus/sfc-website/actions/runs/45810509332) both SUCCESS; merged as a50a0f38. All scenarios use mock CMS, not live Auth/RLS/Storage.
- Pages source: main root; approved isolated synthetic demo file `preview/studio-review/index.html` on main, and source snapshot `preview/developer-studio-demo.html`. No live configuration/SDK, no external connections, mock data only, noindex. Existing latest Pages response not independently verified. No operational credentials or reports.
- Historical QA: [V2.9_QA_REPORT.md](V2.9_QA_REPORT.md), [V3.0_P1_QA.md](V3.0_P1_QA.md), [DEVELOPER_D0_D4_QA.md](DEVELOPER_D0_D4_QA.md). Their candidate-era notes are retained as historical evidence; latest status here.

## Readiness A verification
- PR [#15](https://github.com/pchjesus/sfc-website/pull/15): initial 5637db3 npm and 56 browser cases passed; integrated test failed on retired preview selector. Corrected test verifies both method and limitations in the shared DOM. Code candidate 036c82a [quality 46019874948](https://github.com/pchjesus/sfc-website/actions/runs/46019874948) and [preview QA 46019874946](https://github.com/pchjesus/sfc-website/actions/runs/46019874946) SUCCESS. 56+8+11+12=87 mock scenarios. Final 7e08214 changed only QA docs; [quality 46019900562](https://github.com/pchjesus/sfc-website/actions/runs/46019900562) SUCCESS; final duplicate preview workflow was still recording clips at last check. Codex [review receipt](https://github.com/pchjesus/sfc-website/pull/15#issuecomment-7221286984) no findings on 5637db3; subsequent changes limited to test selectors, identical synthetic preview snapshot at approved route and documentation. No separate security review. See [READINESS_A_QA.md](READINESS_A_QA.md).
- Owner approved merge and deployment after QA. Actual latest Pages HTTP response cannot be verified from this environment. No production migrations/accounts/files changed.

## Readiness B verification
- PR [#16](https://github.com/pchjesus/sfc-website/pull/16) merged after 90 mock browser scenarios, npm test, both workflows and Codex no findings on `0d1bc0e`. See [READINESS_B_QA.md](READINESS_B_QA.md). R2 publication review/file guard and R3 typed prompts/field selection/JSON export implemented. Actual Auth/RLS/Storage and Pages response unverified; arithmetic and durable orphan reconciliation deferred.

## Readiness C / D verification
- PR [#17](https://github.com/pchjesus/sfc-website/pull/17): 93 mock browser scenarios; [quality](https://github.com/pchjesus/sfc-website/actions/runs/46023119136), [preview](https://github.com/pchjesus/sfc-website/actions/runs/46023119219) passed. Main `6f1c6e71364ca66d895b0a9b5dd65f0a67008bd6`. Local backup validation, deterministic isolated workspace, diagnostic export. Actual restoration and SQL migration NOT RUN.
- PR [#18](https://github.com/pchjesus/sfc-website/pull/18): [quality](https://github.com/pchjesus/sfc-website/actions/runs/46023377291) passed, merged `76792eff3f5d9a56ddceaa64e5fdd082f57496d8`. R5 guide and integrated mock lifecycle. Separate preview workflow not run on dependent-base PR.
- PR [#19](https://github.com/pchjesus/sfc-website/pull/19): [quality 46023596851](https://github.com/pchjesus/sfc-website/actions/runs/46023596851) passed 95 mock scenarios (62+10+11+12), merged `521867a489edd061a4339d394f59835e8c3d32ec`. R6 public research normalization/search/pagination/history and related-candidate logic.
- PR [#20](https://github.com/pchjesus/sfc-website/pull/20): [quality 46024139338](https://github.com/pchjesus/sfc-website/actions/runs/46024139338) passed 97 mock scenarios (63+10+12+12), merged `b4c8b66e03be3b8764ce63b791e8fda310f4f80d`. R7 preview/consent/validation and stale-data failure handling. Separate Preview QA not triggered on dependent PRs R5–R7.
- PR [#21](https://github.com/pchjesus/sfc-website/pull/21): final candidate `25e76dcbb45c4658bb0d8e0e939a47d6b30b6ee5`, [quality](https://github.com/pchjesus/sfc-website/actions/runs/46120373593) and [preview](https://github.com/pchjesus/sfc-website/actions/runs/46120373600) SUCCESS. 63+11+12+12=98 mock scenarios. Keyboard traversal first Tab reached skipMain; local synthetic LCP 236ms, CLS 0 (not field or Lighthouse). [Codex receipt](https://github.com/pchjesus/sfc-website/pull/21#issuecomment-7235836656) no findings; separate security review not run at that point. Merged `b3aa5edeba1f768b03ae7a8a002e416947a63319`. Earlier failures retained in READINESS_G_QA.md. Actual Pages HTTP not independently verified.

## Next starting point
R0–R8 and Preflight merged, 100 mock scenarios and post-merge CI/Pages workflow verified. Independent security review, direct live HTTP verification, actual Auth/RLS/Storage, report/content approval and real PDF/publication remain gated. See [V3_RELEASE_PREPARATION.md](V3_RELEASE_PREPARATION.md). H0–H4 ownership/handover roadmap approved for documentation only; no H0/H1 audit or implementation yet. See [이관 및 인수인계 로드맵](OWNERSHIP_AND_HANDOVER_ROADMAP.md). PERF0–PERF4 approved for documentation only; no formal measurement or implementation authorized yet. Freeze H/PERF and new feature work until receipt of actual report or developer consultation (2026-12-09), then reassess with owner. No ownership transfer, organization creation, account/production change, paid plan or AI API authorized. v3.1–v3.4 actual data and v4.x provisional ideas remain separate.

## 2026-12-03 Research Harness roadmap status

First real research report received for private content review. [RH-A–RH-F execution roadmap](RESEARCH_HARNESS_EXECUTION_ROADMAP.md) approved for main as **docs-only**; RH-A feature-branch development approved. Draft [PR #27](https://github.com/pchjesus/sfc-website/pull/27) contains candidate rich renderer, AI prompt additions and synthetic preview, but its code is NOT merged to main. Prior R0–R8 functional baseline, Auth/DB/Storage account state, UI and runtime unchanged. The first report's real public release, real Auth/RLS/Storage tests, independent security review and actual public Pages response remain separate gates. H0–H4 and PERF0–PERF4 remain unstarted unless separately approved.

## 2026-12-03 — Research Harness 실행 로드맵 편입 (문서 변경)

[RH-A~RH-F](RESEARCH_HARNESS_V3_PLAN.md) 로드맵을 공식 문서에 추가한다. Research Harness 기능 구현은 별도 브랜치 `feature/research-harness-v3-pilot` / draft PR #27에 있으며, 이 문서 PR은 **실행 코드·운영 데이터·계정·실제 콘텐츠 발행을 변경하지 않는다**. RH-A QA 결과와 정식 발행 보안 게이트는 독립적으로 기록한다. 기존 R0~R8 완료 기준선은 그대로 유지한다.


## 2026-12-03 RH-A–RH-F candidate (feature branches only)

The current task separately authorizes RH-A–RH-F development and Draft PRs, while
main merge, actual report release, Pages deployment and production mutations stay
prohibited. See [execution/QA evidence](RESEARCH_HARNESS_QA.md) and its explicit
NOT RUN gates. #27 stabilizes the pilot; #30 adds conversion/component editing;
#31 refines Reader/Research/Home; dependent Draft #32 (RH-E/F) provides six synthetic
research forms and aggregate QA. This section describes a review candidate, **not
features delivered to main**. Operating main was rechecked at `9a15a1f`; real
source comparison and live Auth/RLS/Storage/security remain open. H/PERF tracks
have not been started by this feature work; the local RH-F comparison is not PERF0.

## 2026-12-03 — Research Harness 기능 코드 main 병합 기준

이전 'RH code feature only' 표기는 병합 **이전 기록**이다. 소유자 최종 승인 후 [#27](https://github.com/pchjesus/sfc-website/pull/27) (RH-A), [#30](https://github.com/pchjesus/sfc-website/pull/30) (RH-B/C), [#31](https://github.com/pchjesus/sfc-website/pull/31) (RH-D), [#32](https://github.com/pchjesus/sfc-website/pull/32) (RH-E/F 합성 테스트/운영 게이트), [#33](https://github.com/pchjesus/sfc-website/pull/33) (Reader·Preview 통일)이 main에 순차 병합됐다. 운영 main merge SHA: `3ca885b7f65140683bc5db255745beaec1376863`.

기존 네 기능 단계 최신 HEAD는 각자 GitHub Actions QA/browser **SUCCESS**. 마지막 UI 수정은 사용자 직접 시연 검수, 전체 JS 구문·렌더러 예외·모의 Reader 데이터, Studio/Reader 독립 HTML 생성 일치 검증을 완료했으나 **사전 PR Playwright는 NOT RUN**(GitHub App 기반 PR에 워크플로 미트리거). 최종 main 병합 후 [통합 QA](https://github.com/pchjesus/sfc-website/actions/runs/46933777695)와 [Pages](https://github.com/pchjesus/sfc-website/actions/runs/46933774999)에서 실행·배포 결과를 확인해야 한다. 이 문서가 동작 테스트의 성공을 선제적으로 선언하지 않는다.

사용자 검수: Studio와 Reader 시안은 표시가 되었으나 표·그래프 삽입 경험은 개선 필요 [#35](https://github.com/pchjesus/sfc-website/issues/35) (RH-C 후속 / v3.2 작성 UX). **실제 GS건설 원본 수치·저작권/발행 권한 대조, 실제 Auth/JWT/RLS/Storage, 백업·복구 실증, 개인정보·파일/문서 공개 승인 및 H0/PERF0은 아직 수행되지 않았다.** 테스트용 모의 연구만 코드에 포함하며 외부 실제 보고서 공개는 별도 승인이다. 다음 단계와 출시 게이트는 [v3 로드맵](V3_ROADMAP.md) 10항 및 [발행 준비](V3_RELEASE_PREPARATION.md)를 따른다.

## 2026-12-04 — NAV 발견성 개선 후보 및 RH-C B+ 후속

학회장의 첫 방문 피드백(영어 메뉴 인지·메뉴 발견 어려움·Home 바로가기 부재·모바일 시각 비중)을 바탕으로 [NAV-0~NAV-4](NAV_DISCOVERY_ROADMAP.md)를 v3.0 코드 발행 이전 단계에 추가. NAV 기능 후보는 별도 `feature/nav-1-mobile-discovery` 브랜치에서 개발하며 해당 변경은 별도 QA 및 사용자 승인된 main 병합/Pages 검증 후 운영 완료로 표기한다. RH-C B+는 기존 Studio와 저장·Reader 형식을 유지하는 Google Docs/Sheets 조작 패턴의 선택적 참고로, Issue #35 후속 별도 PR이며 미착수. 원본 보고서·실운영 인증·권한·Storage 검증과 H0/PERF0 작업은 여전히 별도.


## 2026-12-04 — NAV-5~8 운영 코드 기준선

이전 'NAV 후보' 상태는 현재 이력이며, 학회장 2차 피드백을 반영한 **반복 탭 모션 축소 + Home 중복 제거** 패치가 main에 병합되었다. 로드맵 [PR #38](https://github.com/pchjesus/sfc-website/pull/38) (문서만) → 실행 [PR #39](https://github.com/pchjesus/sfc-website/pull/39), code main HEAD `cf46bb67114663222e63e40616f9468412784250`. 복구 기준 `a97a063dac1eacb9069a04ee0cb2ef5f31552d14`(NAV-1~4 코드, 새 로드맵 반영) 또는 `848aebe4b963e15662c164bb41384f9d8161c497`(계획 문서 이전).

- 후보 QA [run 47292985718](https://github.com/pchjesus/sfc-website/actions/runs/47292985718): static + 전체 mock browser **SUCCESS**, `tests/nav-calm-browser-check.py` 신규 포함
- 후보 시각 모션 [run 47292985770](https://github.com/pchjesus/sfc-website/actions/runs/47292985770): static/browser/9개 비디오·스크린샷 capture **SUCCESS**
- main push 후 QA [run 47293585800](https://github.com/pchjesus/sfc-website/actions/runs/47293585800): static + browser **SUCCESS**
- main Pages [run 47293584073](https://github.com/pchjesus/sfc-website/actions/runs/47293584073): build/deploy **SUCCESS**; 외부 실제 HTTP·사용자 실기기 사용성 확인은 별도

변경 범위: `index.html`, `js/motion.js`, `js/v2.8-motion.js`, `js/site.js`, `js/cms-public.js`, `css/navigation-ux.css`, 테스트와 CI. Home Hero/사진/슬라이드 유지; 첫 방문 내부 타이틀만 짧게 표시, 재방문/스크롤 수동 애니메이션 제거; 홈에 기존 4개 바로가기+대표 연구 1건+게시된 소식만 보존(미발행시 DEMO 명시). RI 0.1/Studio/Reader/권한/DB/Storage/실제 PDF 미변경. [NAV QA 상세](NAV_DISCOVERY_ROADMAP.md). **다음 우선작업: Studio B+ Issue #35**, GS건설 원문·권리 대조 및 실제 Auth/RLS/Storage/파일 공개 게이트는 별도 승인 전 NOT RUN, H0~H4/PERF0~4 미착수.
