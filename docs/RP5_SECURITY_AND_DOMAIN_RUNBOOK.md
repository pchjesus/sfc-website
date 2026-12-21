# SFC — RP-5 운영 보안·도메인 실행 명세 (2026-12-19)

[D4 전환 현황](CURRENT_BASELINE.md#d4-status) 기준으로 MFA 신규 적용은 후속 과제다. 기존 복구 수단은 전환 전에 확인한다. 로그아웃 후 RPC 세션 거부와 일반 CMS의 역할 회수에 따른 RLS 거부를 별도 기록한다.

**2026-12-21 운영 RPC 완료 (#72):** 병합 전 main `15b18f7`(#74 및 후속 공개 Research 수정 포함). 검증 SQL blob `1616988528a2d05429940b174bca8a0b08ff0190` 운영 설치, 실제 JWT strict 8/8 PASS(실패·부분·미실행 0), 동일 미만료 JWT 권한 회수 및 로그아웃 전후 거부, 실제 자연 만료, private schema 차단, RPC/직접 SQL `27,908,817 bytes` 일치(3/3 DB). 임시 계정·세션·refresh token 0, 기존 관리자 및 Auth 각 1명, 기존 RLS/ACL/DEFAULT PRIVILEGES 보존, 신규 Advisor 경고 0(기존 유출 비밀번호 보호 WARN 1). 소유자 Studio 두 게이지 정상 확인 및 전용 Secret key 폐기·Codex HTTP 시크릿 제거 보고 완료. 공식 Dashboard Usage 수치는 별도 미확인. D4 미적용, #73 별도 검증·승인; 기타 RP-5C·MFA/복구·격리 복원·v3.1~3.4/PERF2·3/H0~H4 유지. 아래 과거 미적용/미검증 상태는 당시 이력이다. [운영 완료 기록](RPC_PRODUCTION_VALIDATION_2026-12-21.md).

**2026-12-21 v3.0.3 운영 기준 (`main` `34595d0`) 및 PR #72 RPC 안정화 연계:** PR #69~#71 병합·Pages SUCCESS. PR #72에서 ChatGPT 독립 검수 P1-01~03 및 P2 반영 완료(`service_role` 명시적 ACL 회수 + 커밋 전 `aclexplode` fail-closed 검사, `verify-usage-rpc-jwt.mjs` 기본 strict·동일 JWT 사전/사후 상태 전환 증거·타임아웃·리다이렉트 차단·비밀정보 미출력, 로컬 `postgres:17.12-alpine` + `GoTrue` + `PostgREST` 운영 `DEFAULT PRIVILEGES` 재현 10종 + strict 6사례 PASS). 2026-12-21 독립 읽기 전용 점검으로 PG 17.12, `pg_read_all_stats`, `auth.sessions`, 관리자 1명, 기존 `auth_leaked_password_protection` WARN 1건 확인(적용 직전 `sfc_private` 노출 여부 및 인원 재확인 필수). **운영 RPC 설치 및 실운영 JWT 6사례 시험은 `NOT RUN`**이며, [운영 RPC Runbook](RPC_PRODUCTION_DEPLOYMENT_RUNBOOK.md)의 임시 테스트 계정 순차 절차로 RP-5C 비관리자 JWT/권한회수 잔여 시험과 연계 가능. MFA·운영자 계정 복구·격리 복원·`photo_url`·유출 비밀번호 보호·개발자 역할 분리는 별도 승인 유지.

**2026-12-21 v3.0.1 운영 기준:** RP-5A 가입 차단/익명 로그인 OFF 및 최초 관리자 bootstrap은 출시 보고, main 보호 활성은 직접 확인. RP-5C 익명·관리자 시험 일부 보고 PASS, 비관리자 JWT/회수/복구 미실행. MFA 및 복구 책임 우선. photo_url 미적용; 실제 변경은 별도 승인. 도메인 선택. 계기판 RPC는 별도 승인·3역할 검증. [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) · [최신 기준](CURRENT_BASELINE.md). 기능 기준 main `7dcf56d` CI/Pages SUCCESS. 아래 이전 날짜의 상태·계획·검증 증거는 당시 이력이며 현황은 이 항목이 우선한다.

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 후속 출시 준비 통합:** [Boyacto 선별 통합·검수 기준](LAUNCH_READINESS_INTEGRATION_2026-12-19.md) 우선. 최신 RP-3 main `ae2db0e` 기반으로 People 공개 사진 등록/철회 UX·저장 충돌·파일 확인 기록, Studio TSV/서식/undo, 읽기 전용 공개 권한 감시 및 도메인 URL 일치 도구를 통합한다. 코드 후보와 CI/병합/배포 상태는 live HEAD에서 확인. 실제 photo_url migration/사진 공개, Auth 가입 차단·최초 관리자/MFA, DB/Storage 실권한 및 DNS 변경은 미실행·개별 승인. RP-4 원문/JSON/사용자 시안 수용 및 RP-5A/B/C·L0~L6 유지. 원본 PDF 한정 예외 외 실제 검수 자료 공개 금지.

**2026-12-19 #51/#54 후속 실행 기준:** [RP-3 수정·RP-4 수용 인수인계](RP3_RP4_REVIEW_HANDOFF.md). #51 `a09b7ab` 문서 검수 및 CI SUCCESS, main `670d22c`에 병합; Antigravity의 RP-1/2 7/7 자동 검수 보고는 기록으로 수용하되 비공개 원문/JSON 전수 대조와 사용자 시각 수용은 PENDING. #54는 기준선·비강조 범용 기능 및 리뷰 보완 후보(명시적 기준선 문법, 하위 호환, 축·접근성·편집/저장 회귀); 실제 병합/배포·CI 상태는 live 확인. RP-4 4/4는 Antigravity 보고, 상세 실자료 증거/사용자 통합 시안 검수 대기. 다음 작업은 RP-4 수용 및 RP-5A/B/C 운영 준비(개별 승인), RP-6 발행 별도 승인. 이전 Antigravity 대기 지침은 이 사용자 승인 범위의 검수/수정/병합을 막지 않으며, 추가 개발·운영 변경을 자동 승인하지 않는다.

**문서 반영 승인 / 실운영 변경은 별도 승인.** [RP 로드맵](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md), [H0–H4](OWNERSHIP_AND_HANDOVER_ROADMAP.md), [L0–L6](V3_RELEASE_PREPARATION.md)의 실행 세부 기준이다. boyacto 자문과 실제 읽기 전용 점검을 반영한다. GitHub Pages + Supabase 유지. Cloudflare 이전·프록시 도입은 활성 범위 밖이다.

## 1. 증거와 남은 위험

기준 main `bb4a7ae33ba7aff328901a2501aedfce68e693f1` ([CI](https://github.com/pchjesus/sfc-website/actions/runs/50445321035), [Pages](https://github.com/pchjesus/sfc-website/actions/runs/50445319546) SUCCESS). [Draft PR #51](https://github.com/pchjesus/sfc-website/pull/51) `ee0a0cc52ed91a16c8162d1761e378182d8d20af`의 [static/browser QA](https://github.com/pchjesus/sfc-website/actions/runs/50446211324) 및 [preview QA](https://github.com/pchjesus/sfc-website/actions/runs/50446211336) SUCCESS. 문서만 추가된 PR이며 실제 비공개 RI JSON/HTML의 독립 재실행 증거가 아니다. RP-1/2 자동 검수 보고 수용, 최종 수용은 대기. PR #51은 아직 Draft, 이 문서로 병합하지 않는다.

| 항목 | 2026-12-19 관측 | 판정/후속 |
|---|---|---|
| GitHub main | 보호 false, repository rulesets 0 | 보호 정책 미설정 확인, RP-5A |
| Supabase public CMS | 6개 테이블 모두 RLS on, anon 공개/예약시점 조건 및 관리자 쓰기 정책 존재 | 읽기 전용 정책 검사 PASS; 실제 JWT/CRUD NOT RUN |
| Supabase Auth / CMS | Auth 0, 관리자 0, 게시물 0, 인물 0 | 최초 관리자 구성 미완료; 현재 피해 또는 전체 보안 안전성의 증명 아님 |
| Storage | sfc-media public, 20MiB, 파일 0 | 공용 다운로드 우회 가능; 파일 분리/철회 시험 필요 |
| People | photo_url 없음 | PR #47 표시/억제 UI만 배포; 사진 저장·게시 별도 승인 |
| Security Advisor | warning 이상 0건 | 해당 시점 자동 검사 결과에 한정; 독립 리뷰/실권한 시험 대체 불가 |
| 공개 가입 | #56 Antigravity guard:public FAIL, disable_signup=false | 실환경 재확인 보고; 출시 차단. 대시보드 현재 설정 확인 후 승인받아 차단 |
| MFA·복구 | 미확인 | GitHub/Supabase/등록기관 운영자, Studio 관리자 별도 확인 |
| DNS/HTTPS | 자문상 ICN 응답/HSTS, 후보 도메인 미등록 추정 | 독립 HTTP/DNS 조회 미확인; 구매 가능·TLS 설정으로 단정 금지 |
| PDF | 승인된 원본 1개만 공개 참고 브랜치에 보관 | main/Pages 배포와 분리; 공식 Research 발행 및 권리 확인 별개 |

Cloudflare를 정적 사이트 앞에 두어도 브라우저의 Supabase 직접 요청은 자동 보호되지 않는다. 정적 자산 역시 스크립트 변조 시 관리자 토큰/인증정보와 공개 콘텐츠에 영향을 줄 수 있으므로 코드·계정·배포 무결성을 보호한다. 프런트엔드 publishable/anon 키는 공개 전제이며 secret/service_role은 절대 노출하지 않는다.

## 2. RP-5 세부 작업과 승인

| 단계 | 실행 내용 | 완료 증거 / 주의 |
|---|---|---|
| RP-5A 보안 우선 정비 (H0/H2/L2/L3) | A1 Auth 설정 확인 및 신규 가입 차단; 익명 가입/사용하지 않는 로그인 제공자·수동 연결 점검. A2 최초 관리자·초대·allowlist·최대 3명·개인 계정 MFA/회수/복구. A3 GitHub main 보호/Ruleset, PR·필수 CI, force push/삭제 금지, 제한된 bypass 및 복구 담당. A4 공개/비공개 파일 정책 결정 | Auth config 전후 상태, 가입 거부와 초대/로그인/재설정 정상, 허용 관리자만 권한. 규칙 활성 후 테스트 PR과 정상 Pages 배포 확인. 실제 설정/계정/권한/저장소 변경은 건별 승인. |
| RP-5B H0/PERF0 (읽기 전용, 승인 후 병행) | 저장소/소유권/URL/path/Actions·토큰 권한·외부 SDK/CDN·MFA/복구/비용 의존성 인벤토리, 실제 Pages Lighthouse/HAR/리소스·네트워크·기기별 측정 | H0 발견·담당·변경 필요성, PERF0 환경/SHA/반복 측정·중앙값·병목. 자료 없는 항목 NOT RUN. 실제 위험이 입증된 보완만 별도 PR. |
| RP-5C 실환경 보안 수용 (L0~L3) | 독립 보안 검토, 승인된 테스트 데이터·계정으로 실제 anonymous/nonadmin/admin JWT, DB/RLS/Storage·회수·복구 및 직접 URL 시험, 정적·브라우저 회귀 | 아래 테스트 매트릭스, 정책/테이블/역할/실제 응답과 판정, 테스트 데이터 정리 및 복구. P0/P1 미해결 시 발행 금지. |
| H1/H2-D 도메인 (선택, 병행) | 확정된 도메인에 한해 아래 runbook 실행 | 구매/결제/DNS/TLS/인증 주소 변경 별도 승인. 현재 Pages 주소로도 출시 가능. |

A1~A4는 RP-1~4와 독립 병행 가능하며, RP-5B가 A를 지연시키지 않는다. H0 주요 인벤토리 및 PERF0 핵심 실측은 #56에서 확보; 상세 측정·책임/복구 확인 잔여. 불필요한 코드 수정 없음. 소유권·MFA·도메인 계정은 가능하면 개인별 관리자/학회 소유 조직·역할 위임을 사용하고, 개인 로그인/OTP/복구코드 공유 금지. 공용 운영 연락처, 후임에게 넘길 권한, 등록기관 명의·자동연장/결제 책임과 만료 알림을 기록(구매 기간은 비용 승인 후 결정).

### A1~A4 실행 순서

1. Supabase Dashboard → Authentication 설정에서 Allow new users to sign up / Allow anonymous sign-ins 등 현 상태를 읽고 기록. 사용자 승인 후 신규 공개 가입 차단. `disable_signup=true` 확인, 실제 public signup 거부 시험(실험 계정/메일 사전 승인); 기존 허가된 관리자 로그인/초대/복구 동작 점검. 공개 UI에 가입 버튼이 없다는 것만으로 차단 판정하지 않는다.
2. 최초 관리자 Auth 계정을 승인된 초대/관리자 생성 방식으로 준비하고 CMS allowlist 부여 여부를 별도 검증. 최초 관리자 bootstrap은 승인된 경로로만, 비밀키·메일·복구코드·JWT는 기록/공개 금지. 최대 3 superadmin 유지; 독립 developer 역할은 후보 SQL 미적용이며 자동 활성화 금지. 대시보드 MFA와 Studio MFA를 구분; Studio MFA 적용은 별도 설계/검수.
3. GitHub 개인 계정과 Supabase 대시보드, 도메인 등록기관에 MFA 및 복구 수단 확인. main 규칙 후보: PR 필수, 기존 quality.yml의 qa/browser 및 실제 성공하는 preview 체크 이름 확인, trusted GitHub Actions source, force push·삭제 금지. 1인 운영으로 승인자 부재/자동화 충돌 시 필요한 승인자 수와 break-glass를 합의하고 기록. 규칙 변경 전에 Actions·Pages·GitHub App 권한 및 도메인 설정 시 CNAME 자동 커밋 가능성 확인. 적용 후 정상 PR/실패 체크/직접 push 차단 검증(파괴적 시험 금지).
4. 공개 sfc-media에는 공개 승인 최종 파일만. draft는 로컬/승인된 private Storage 경로(필요시 별도 정책 설계), 짧은 signed URL과 권한·만료 시험. 공개 게시물 비공개화와 파일 URL 철회는 별개. 교체·삭제·캐시/다운로드 잔존·revision 참조·고아 파일 복원 정책 문서화. 이미 받은 사본까지 삭제할 수 있다고 약속하지 않는다.

## 3. RP-5C / L3 실제 테스트 매트릭스

승인된 가상 연구/테스트 파일만 사용하며 운영 데이터 생성·삭제·계정/설정 변경과 비용은 개별 승인. 관리자/비관리자/익명은 실제 JWT 또는 익명 API 키로 각각 요청한다. DB privileged SQL 조회는 정책 구조 검토이며 실제 클라이언트 접근 시험이 아니다. 응답 코드뿐 아니라 반환 행 및 변경 후 DB 상태를 검증(0 rows와 성공 혼동 금지).

| 시험 | 익명·비관리자 | 승인 관리자 |
|---|---|---|
| 게시물 SELECT | 공개·예약 시간 지난 글만; 초안/미래 예약/삭제 글 0 | 의도된 관리자 조회 |
| 게시물 CRUD / revisions | INSERT/UPDATE/DELETE 및 비공개 revision 차단 | 생성·편집·재열기·예약·비공개·복구 성공 |
| 인물/일정/설정/관리자 | 공개 허용 행/필드만; 권한 상승/숨김 데이터/쓰기 차단 | 허용 범위 동작; 관리자 수 상한 |
| Storage | 공개 승인 PDF 직접 GET 가능, draft/private GET 및 쓰기 차단 | 허용 업로드/교체/삭제, 공개 승인 전 업로드 금지 |
| Auth/세션 | 신규 가입 차단, 미허가 사용자 Studio 거부 | 초대·로그인·로그아웃·재설정·권한 회수/토큰 갱신 후 접근 차단 |
| 파일/백업/복구 | 공개 해제 후 신규 접근 정책대로 제한, 캐시/기존 다운로드 한계 기록 | 참조 일치, 최소 백업·격리 복구 시험 |

데이터 API grants, RLS, RPC/SECURITY DEFINER, 공개 Storage 직접 접근, JWT 만료/권한회수 지연도 독립 보안 리뷰에 포함. H3/H4 전체 이전/복구 기능은 후속이지만 최소 백업/복구 책임과 검증은 출시 필수.

## 4. 선택적 도메인 연결 runbook (H1/H2-D)

`sfc-research.co.kr` / `www.sfc-research.co.kr`은 예시 후보일 뿐 구매 가능 미확정. KISA WHOIS 및 등록기관(예: 가비아) 결제 전 조회로 최종 확정. DNS 없음만으로 가용 판단하지 않는다. 기등록 도메인이면 다른 후보 결정. 자동연장·기간·결제/등록자·관리 책임은 사용자 승인.

| 순서 | 작업 | 수용 기준 |
|---|---|---|
| D0 | 등록 가능·명의·비용/연장 확인, 승인 후 구매 | 학회 운영 인수인계 가능, MFA/복구·만료 알림 |
| D1 | GitHub 계정/조직 Pages 도메인 소유권 TXT 인증 | GitHub가 발급한 실제 호스트/값 사용; verified, TXT 유지 |
| D2 | repository Settings → Pages → Custom domain 먼저 등록 | www 또는 apex 선택 확정; 현재 배포 방식 및 CNAME 생성/보호 규칙 충돌 확인. main 자동 커밋이면 HEAD/CI 재확인; Actions 방식은 별도 확인 |
| D3 | DNS 연결(아래 예시), 기존 서비스 레코드 보존 | A/CNAME/TXT 올바른 응답, wildcard 금지. 기존 AAAA/CAA 및 충돌 레코드 점검, DNS 전파 시간 기록 |
| D4 | 인증서 및 Enforce HTTPS | apex/www HTTPS 인증서·리디렉션·기존 github.io 프로젝트 URL 직접 검증; HSTS 유무는 실제 헤더로 확인 |
| D5 | 코드/인증 주소 전환 | canonical/og:url/JSON-LD, robots.txt/sitemap.xml, SEO 후보 스크립트 및 전체 절대 URL 검사. Supabase Site URL/정확한 redirect 허용 경로(새 admin.html + 전환기간 기존 경로), 재설정 링크 시험. 실제 DB 참조·PDF·공유 링크 경로 확인 |
| D6 | 사이트 기능·회귀·실기기 | 7탭, Home/Research/Reader 직접 링크, Studio 로그인/복구, PDF/모바일/카카오 인앱, 404/캐시/키보드. 실패 시 승인된 DNS/Pages/Auth 이전 값 복구 및 검증 |
| D7 | SEO·홍보 | 최종 공개 승인 후 Search Console/Naver Search Advisor, sitemap/robots/canonical 일치. 비공개/admin/검수 URL 검색 노출 방지; noindex는 보안 제어가 아님 |

www 사용 예시: CNAME www → pchjesus.github.io (프로젝트 경로 없이). apex A @ → 185.199.108.153 / 185.199.109.153 / 185.199.110.153 / 185.199.111.153. 실제 적용 전 GitHub 공식 최신 문서와 등록기관 표기 검증. TXT는 GitHub가 발급한 값을 사용, CNAME과 A 레코드는 Custom domain 등록 후 설정한다. DNS/인증서 완료 시간은 보장하지 않는다. 이전 github.io 주소는 직접 접속/리디렉션 검증 전 삭제하지 않는다. 전환 전 스냅샷과 역순 롤백 계획을 기록한다.

실제 최신 main에서 확인된 절대 URL 위치: index.html canonical/og:url/JSON-LD, robots.txt Sitemap, sitemap.xml loc, scripts/research-seo-candidate.mjs 기본 base. js/cms-admin.js resetPasswordForEmail은 location.origin+location.pathname 사용; 허용 redirect를 정확히 맞추고 실제 초대/복구 메일을 확인. 변경 전 전역 검색과 현재 구현 재확인 필수.

## 5. 다음 작업자 지침

1. PR #51 실제 비공개 JSON/HTML 및 원문 대조표 확보; 8 evidence needs_review / 7 issues 처리, 수정→저장→재열기/undo/복구 추가 확인, 사용자 화면 검수. 결과 보고서 보완 후 별도 병합 승인. 공개 PR/Actions에는 실자료 추가 금지.
2. RP-3 결정: 기준선·개별 막대 강조/비강조·신뢰구간을 범용 후보로 검토. 원자료 없으면 추정 금지, 그림 2는 PDF 참조 유지. 실제 필요한 범위 승인 후 별도 코드 PR; 미필수는 SKIPPED 가능. RP-4 비공개 통합 검수.
3. RP-5A/B 병행 가능; 실제 변경은 별도 승인, RP-5C 실제 보안 증거 및 L0~L6 충족 후 RP-6. 도메인 미확정은 Pages 출시 자체 차단 아님.
4. 이 문서 PR은 운영 설정, 계정, DNS, 코드, 콘텐츠를 변경하지 않는다. 최신 main/Actions를 확인한 뒤 다음 실행 범위를 사용자에게 브리핑한다.

## 참고문헌 (APA 7)

- GitHub. (n.d.). [Managing a custom domain for your GitHub Pages site](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).
- GitHub. (n.d.). [Verifying your custom domain for GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages).
- GitHub. (n.d.). [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches).
- Supabase. (n.d.). [General configuration](https://supabase.com/docs/guides/auth/general-configuration).
- Supabase. (n.d.). [Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls).
- Supabase. (n.d.). [Storage buckets](https://supabase.com/docs/guides/storage/buckets/fundamentals).
