# SFC — Ownership & Handover (H0–H4)

**2026-12-21 v3.0.1 운영 기준:** H0 핵심 인벤토리 확보, H1 URL 일치/변환 도구 구현(실제 이전 미실행), H2 현 Pages 운영·최초 관리자·main 보호 완료, MFA/회수·복구·승계 잔여. H3/H4 v3.2 실복원/이관 별도. 계기판 설계는 STUDIO_CAPACITY_MONITORING.md 참조. [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) · [최신 기준](CURRENT_BASELINE.md). 기능 기준 main `7dcf56d` CI/Pages SUCCESS. 아래 이전 날짜의 상태·계획·검증 증거는 당시 이력이며 현황은 이 항목이 우선한다.

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 후속 기준 — 보안 자문·실자료 진행 최신화:** [RP-5 운영 보안·도메인 실행 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) 우선 적용. main `bb4a7ae` CI/Pages SUCCESS, Draft [#51](https://github.com/pchjesus/sfc-website/pull/51) `ee0a0cc` CI/preview SUCCESS, RP-1/2 자동 검수 보고 완료·최종 수용 대기(비공개 JSON/화면·원문 대조·저장 복구 확인 필요). 운영 DB 읽기 전용 예비 확인: CMS RLS 6/6, Auth/관리자/게시물/미디어 0, sfc-media public, photo_url 없음, 보안 advisor warning 이상 0. main 보호/Rulesets 없음. 자문상 공개 가입 활성은 독립 미확인. RP-5A(가입·MFA·초대/allowlist·main 보호·파일 정책), RP-5B(H0/PERF0), RP-5C(실 JWT/RLS/Storage/복구·독립 보안), 선택적 H1/H2-D(도메인)를 구분. 운영 설정 및 도메인 변경, 실제 발행·PR #51 병합은 이 문서 승인 범위 밖.

**2026-12-19 운영 결정:** GitHub Pages를 SFC의 지속 운영 프런트엔드·배포 호스팅으로 유지하며, Supabase PostgreSQL/Authentication/Storage를 단일 백엔드로 사용한다. **별도 호스팅으로 이전하거나 비교하는 실행 계획은 중단**한다. `www.sfc-research.co.kr`은 구매/연결 전 선택적 도메인 후보이다. H0 주요 인벤토리는 #56에서 확보, 세부 책임/계정/복구 확인 잔여. H1~H4 실행은 NOT STARTED. [최신 아키텍처와 출시 게이트](RELEASE_BASELINE_2026-12-19.md) · [v3.x 로드맵](V3_ROADMAP.md).

## 1. 목표 및 운영 선택지
이미 결정된 것은 **호스팅/백엔드의 종류**이다. GitHub Pages → Supabase 구성을 유지하면서 계정 소유권(개인·학회 조직)과 관리·복구 책임자를 어떻게 정할지는 별도 선택이다. 조직으로 소유권이 바뀌더라도 기능상 호스팅을 Cloudflare 등으로 바꿀 필요는 없다. 실제 개인·학회 조직 초대/권한 변경·DNS/DB migration은 이번 문서 정리로 승인되지 않는다.

개인 계정에서 계속 개발하더라도 학회나 전혀 다른 계정으로 이관 가능하도록 설계한다. 기존 디자인/7탭, 공개 열람, 최대 3명 운영 관리자, 별도 개발자 역할 후보(미활성) 유지. GitHub·Supabase의 조직 소유자는 별개 서비스 권한이며 Studio 관리자는 콘텐츠 운영자다. 회장단에 불필요한 인프라 최고권한을 부여하지 않는다. 개인 비밀번호 공유 금지. 조직은 개인 계정으로 생성하고, 향후 지정 책임자를 개별 계정으로 초대 가능.

| 방식 | 인프라 소유 | 개발 | 콘텐츠 |
|---|---|---|---|
| A 직접 관리 (현재 유지) | 현재 개인 계정 | 제작자 | 승인된 회장단 Studio |
| B 공동 운영 | SFC 전용 GitHub/Supabase 조직 | 제작자 또는 후임 | 회장단 Studio |
| C 완전 이관 | 다른 개인/학회 조직 소유 | 후임 또는 별도 위임 | 회장단 Studio |

실제 이전 시점은 별도 승인. 개인 프로젝트/계정 전체를 넘기지 않고 SFC 저장소와 프로젝트만 대상으로 한다. 개인 유료 AI/개발 구독 없이 기본 호스팅·콘텐츠 운영이 가능하도록 한다. 기존 Git 커밋/기여 이력은 보존 대상으로 한다.

## 2. 단계별 명세

| 단계 | 시기 | 범위/산출물 | 완료 기준 | 상태 |
|---|---|---|---|---|
| H0 Dependency Audit | 보고서 전 가능 | repo/owner/base path/절대 URL, Supabase URL/Auth, Actions·Codex·ChatGPT 연결, DNS·검색·비용 의존 목록 | 유지/변경/재인증 대상과 위험·담당자를 식별; main 보호/Rulesets, MFA·외부 SDK/Actions 권한, 비밀값 제외 | 주요 인벤토리 확보 / 세부 확인 잔여 (#56) |
| H1 Portable Architecture | 출시 전 후보, H0 후 | GitHub Pages 하위 경로/선택적 자체 도메인에 맞는 공개 설정 중앙화·상대 경로·안정 URL 테스트 | 합성 환경에서 owner/path/domain 변경 시 7탭·Reader·Studio·첨부·공유·인증 경로 회귀 통과; 정상 코드 무의미한 개편 금지 | URL 도구 완료 / 실제 이전 미실행 |
| H2 Ownership & Launch | v3.0 전후 | 현재 GitHub Pages+Supabase를 전제로 소유 계정/책임자·복구·운영 계정 확정, 선택 시 자체 도메인·HTTPS·Auth redirect, 출시 후 검색 등록 | 가입 차단·MFA/초대/allowlist·복구/인수인계, main 보호·도메인 TXT→Custom domain→DNS→HTTPS→Auth redirect 순서 검증; 실제 변경은 건별 승인 | 부분 완료 / MFA·회수·복구 잔여 |
| H3 Backup & Recovery | v3.2 중심 | Git mirror 및 별도 PR/이슈/설정 기록, DB 스키마/데이터, Storage 원본, Auth/권한/설정 복구 방법, manifest·체크섬, 격리 복원 | 누락/권한/파일 바이트/참조·복구 검증; RPO/RTO는 실제 측정 후 설정, 비밀·개인정보는 보호된 외부 보관 | NOT STARTED |
| H4 Transfer & Succession | v3.2 중심, 실제 이전 필요 시 | 다른 개인/조직 이전 runbook, GitHub Pages/DNS·Supabase·외부 연결, 권한 교체, 이전 전후 대조·실패 대응, 후임 독립 운영 훈련 | 후임이 제작자 계정 없이 배포/복구/Studio 운영 가능; 이전 실행 여부·검증 범위·잔여 제약 기록 | NOT STARTED |

H0 의존성 감사와 H1 경로·설정 이식성 검증은 실제 보고서가 없어도 진행 가능하다. 이제 대상은 **현재 GitHub Pages의 `/sfc-website/` 하위 경로, 선택적 자체 도메인, Supabase Auth redirect/파일·DB 의존성**이며, 호스팅 플랫폼 비교·이전 계획은 포함하지 않는다. H2에서 계정·관리/복구 책임자와 도메인 사용 여부를 결정하되 현재 Pages 주소만으로 v3.0을 출시할 수 있다. H3는 실제 DB·Storage·Git/설정 복원 가능성을, H4는 후임이 GitHub Pages+Supabase를 계속 운영할 수 있는지를 검증한다. H0/PERF0은 **읽기 전용 진단**으로 실제 보고서 검수와 병행할 수 있지만, 실운영 비밀값·계정·DNS/DB/Storage 변경·복원 훈련은 별도 승인 후 실시한다.

## 3. 실제 이전 runbook 요구사항 (설계 후보; 미실행)
1. 승인 및 범위: 대상 계정/조직 권한, 요금제/무료 프로젝트 제한, 비용 담당, 도메인 등록 명의·갱신, GitHub Apps/Actions/Pages와 Supabase 연결 제약 확인. 인수 책임자 및 복구 연락처는 보호된 곳에 기록.
2. 백업: 현재 SHA/branches/tags, PR·이슈 및 Actions/Pages 설정, DB 스키마·데이터·정책·Auth 관련 복구 가능 범위, Storage 원본과 해시/참조, 인증 설정 및 권한 인벤토리. Git clone과 Studio JSON만으로 완전한 복구를 주장하지 않음. 비밀값/토큰은 안전한 별도 전달 및 필요 시 회전; public repo/CI artifact 금지.
3. 이전 직전: 쓰기 중지/점검 시간과 허용 중단 시간 합의, 백업 검증·가능한 복원 리허설, DNS/HTTPS 및 기존 링크 대응, 실패시 복구 경로 확인.
4. GitHub: 저장소 자체 transfer 우선; 대상 조직 권한 및 앱 재인가, Pages 재배포·HTTPS/도메인 검증, Actions/환경/시크릿/보호 규칙 확인. GitHub 저장소 링크 리디렉션과 Pages URL은 구별; 옛 Pages 자동 리디렉션을 가정하지 않음. 별도 도메인 사용 시 DNS 및 검증 상태 재확인.
5. Supabase: 가능하면 동일 프로젝트의 조직 이전 우선(인프라 재생성/지역 이전과 다름). 이전 전제(원본 조직 Owner, 대상 멤버, 활성 GitHub 통합/프로젝트 역할/로그 드레인 제약)와 대상 플랜/무료 한도 확인. 동일 프로젝트 ref/API/데이터 유지 여부, 인증 설정·Storage 정책·파일·키 및 접근권한을 사후 대조. 새 프로젝트 마이그레이션이 필요한 경우 별도 작업/승인. 키 무조건 유지 또는 무중단을 보장하지 않음.
6. 도메인/검색: 학회 책임자가 등록기관·DNS·갱신 및 2FA/복구 권한 보유. DNS 변경·TLS, canonical/OG/robots/sitemap, Search Console/Naver 소유권 인증 및 기존 URL 변경 정책 확인. 검색 순위/색인 시점 보장 금지.
7. 인수 검증: 변경 전후 DB 행 수 및 정책, 파일 해시/직접 열람, anon/비관리/관리 권한 음성·양성 테스트, 관리자 로그인/복구, 7탭/Reader/Studio/공개 PDF, 링크와 모바일, CI/Pages, 후임 계정 독립 접근 확인. 비공개 자료 노출 금지.
8. 마감/장애 대응: 실패 시 서비스 쓰기 중지 및 원인별 복구(소유권 역이전은 대상 권한·플랫폼 조건 확인 후 별도 승인; DNS/배포/인증 원복은 가능한 범위만). 무손실/무중단을 사전 보장하지 않는다. 완료 후 이전 책임자 접근권한·토큰 정리, 새 소유자가 스스로 복구/갱신 가능한지 확인. GitHub 개인 기여 이력은 유지하되 기여 표시 조건 별도 확인. 무료 Supabase 슬롯 반환은 이전 및 기존 Owner/Admin 권한 해제 후 한도 재확인.

## 4. 품질/승인 기준
H 단계별 승인/검증 결과와 SHA, Actions, 환경, PASS/FAIL/NOT RUN 기록. mock·staging·실환경을 구분하고 미해결 P0/P1 및 비공개 노출은 차단. 실제 계정 생성, 역할 migration, 유료/API 사용, 도메인 구매, 인프라 이전, credential 변경, 운영 복원·삭제, 공개 발행은 별도 승인. 이번 문서 변경은 어떤 단계의 착수나 완료를 의미하지 않는다.

## 5. 참고문헌 (APA 7)
- GitHub. (n.d.). *Transferring a repository*. https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository
- GitHub. (n.d.). *Managing a custom domain for your GitHub Pages site*. https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site
- Supabase. (n.d.). *Project transfers*. https://supabase.com/docs/guides/platform/project-transfer
- Supabase. (n.d.). *Redirect URLs*. https://supabase.com/docs/guides/auth/redirect-urls
- Supabase. (n.d.). *Billing FAQ*. https://supabase.com/docs/guides/platform/billing-faq
