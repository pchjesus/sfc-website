# SFC — Ownership & Handover (H0–H4)

2026-12-02 KST · 소유자 합의: 로드맵/문서 반영만 승인. H0~H4 모두 **NOT STARTED**. 조직 생성, 초대, 코드 변경, DNS, 소유권 이전, 운영 백업 실행, 유료 전환, DB/Auth/Storage 설정 변경은 이번 범위 밖. [기준선](CURRENT_BASELINE.md) · [v3.x 로드맵](V3_ROADMAP.md) · [출시 게이트](V3_RELEASE_PREPARATION.md).

## 1. 목표 및 운영 선택지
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
| H0 Dependency Audit | 보고서 전 가능 | repo/owner/base path/절대 URL, Supabase URL/Auth, Actions·Codex·ChatGPT 연결, DNS·검색·비용 의존 목록 | 유지/변경/재인증 대상과 위험·담당자를 식별; 비밀값은 기록하지 않음 | NOT STARTED |
| H1 Portable Architecture | 출시 전 후보, H0 후 | 필요한 곳만 공개 설정 중앙화·상대 경로·안정 URL, Pages 하위 경로/자체 도메인 테스트 | 합성 환경에서 owner/path/domain 변경 시 7탭·Reader·Studio·첨부·공유·인증 경로 회귀 통과; 정상 코드 무의미한 개편 금지 | NOT STARTED |
| H2 Ownership & Launch | v3.0 전후 | A/B/C 선택, 최종 주소·복구 책임자·운영 계정 계획, 선택 시 조직/도메인 연결·HTTPS·Auth redirect, 출시 후 기본 검색 등록 | 선택된 운영 구조 및 로그인/복구/배포/익명 열람 검증; 실제 변경은 건별 승인 | NOT STARTED |
| H3 Backup & Recovery | v3.2 중심 | Git mirror 및 별도 PR/이슈/설정 기록, DB 스키마/데이터, Storage 원본, Auth/권한/설정 복구 방법, manifest·체크섬, 격리 복원 | 누락/권한/파일 바이트/참조·복구 검증; RPO/RTO는 실제 측정 후 설정, 비밀·개인정보는 보호된 외부 보관 | NOT STARTED |
| H4 Transfer & Succession | v3.2 중심, 실제 이전 필요 시 | 다른 개인/조직 이전 runbook, GitHub Pages/DNS·Supabase·외부 연결, 권한 교체, 이전 전후 대조·실패 대응, 후임 독립 운영 훈련 | 후임이 제작자 계정 없이 배포/복구/Studio 운영 가능; 이전 실행 여부·검증 범위·잔여 제약 기록 | NOT STARTED |

H0/H1은 실제 보고서 없이 가능하지만 보고서 수령 또는 12월 9일 개발자 자문 후 범위 재확정 및 별도 착수 승인 전 실행하지 않는다. [성능·경량화 로드맵](PERFORMANCE_AND_EFFICIENCY_ROADMAP.md)와 연계하여 H0에서 GitHub Pages/Cloudflare 등 후보 비교 범위를 검토하고 H1에서 호스팅별 경로 호환, H2에서 최종 호스팅 선택, H4에서 호스팅 변경 runbook을 다룬다. 동일 SHA·설정·데이터·측정 조건으로 호스팅 효과를 비교하고 코드 변경 효과와 분리한다. Cloudflare 가입/시험 배포/이전은 별도 승인; 현 호스팅 유지. 보고서 분석과 기존 v3.0~v3.4 작업은 병행 가능. H2에서 자체 도메인·조직 이전은 선택이며 기존 주소로 출시 가능. 주소 변경 결정 시 실제 운영 계정 발급 및 검색엔진 등록 전 확정하는 것을 선호한다. v3.4에서는 보고서별 URL과 기존 링크 호환, 검색 캐시/공개 상태 동기화 심화. 실제 이전을 v3.2까지 강제로 미루거나 서두르지 않는다: 앞당길 경우 H3/H4 중 해당 이전에 필요한 최소 백업, 검증 및 복구 게이트를 먼저 충족.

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
