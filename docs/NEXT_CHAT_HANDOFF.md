# SFC 홈페이지 — 다음 채팅 개발 인수인계 (2026-12-19)

**2026-12-20 v3.0 출시 전 기준선 최신화:** `main` `dca7f5c` ([CI #50586786174](https://github.com/pchjesus/sfc-website/actions/runs/50586786174) 17종 Playwright SUCCESS, [Pages #50586784773](https://github.com/pchjesus/sfc-website/actions/runs/50586784773) SUCCESS). **PR #58(RP-4H2)·#59(RP-4H3)·#60(PERF1)·#61(RP-4H4 선별) 모두 `main` 병합·배포 완료** — 중복 개발 금지. 실배포 PERF1 5회 공식 재측정 완료(모바일 Cold LCP `6,272ms` → `2,544ms` -59.4%; PERF2/3 v3.1+ 이관). 비공개 `dca7f5c` 격리 RP-4H5 7/7 PASS 보고 — **사용자 최종 수용(L5) PENDING**. 남은 출시 차단 작업은 **RP-5A 운영 보안 설정(공개 가입 차단 P0 · 최초 관리자 SQL bootstrap·MFA · `main` 보호 `qa`/`browser` P1)** → **RP-5C 실환경 3역할 JWT/RLS/Storage/복구(L3)** → **RP-6(L4 권리 확정 + L6 공식 발행)** 순서로 개별 승인 후 진행.

**2026-12-19 Boyacto 실자료 추가 발견사항 — 최신 실행 기준:** [Research Harness 출시 전 보완 RP-4H1~H6](RESEARCH_HARNESS_HARDENING_ROADMAP_2026-12-19.md). 이전 #56 자동 검수 보고는 유효한 역사적 증거이나 RP-4 최종 수용을 보류한다. 기존 #54 기준선/세로 막대/muted 및 #55 편집 안전성은 유지·재검증, 신규 결함은 재현 후 최소 수정. 숫자·표·파서 안전, 저자/권리와 검토 근거 보존/발행 게이트를 출시 전 필수로 추가하고 문서 표현·목차·그래프 확장은 선별 시행. 비공개 검수 자료는 저장소/Pages/Actions에 올리지 않는다. RP-5A/C 보안 게이트와 PERF1 우선순위는 유지·병행 가능; 실제 구현 및 운영 변경·공식 발행은 별도 승인. 이 문서 반영은 개발 착수/통과가 아니다.

**2026-12-19 PR #56 최신 감사 기준:** [RP-4/RP-5 감사 보고서](RP5_AUDIT_AND_READINESS_REPORT_2026-12-19.md). 기준 main `4fd5482` CI/Pages SUCCESS; #51/#54/#55 병합 완료. Antigravity 최신 실자료 격리 RP-2 7/7·RP-4 4/4 PASS 보고(원문/JSON 전수 대조, evidence 8개/issues 7개 상세 결과, 사용자 시안 수용 PENDING). RP-5A 읽기 진단: 공개 가입 활성 재확인(출시 차단), 익명 가입 UNVERIFIED, 관리자/이력 익명 거부, 빈 게시물 결과 INCONCLUSIVE; main 보호/Rulesets 없음 보고. 운영 변경 및 RP-5C NOT RUN. H0 주요 인벤토리 및 PERF0 핵심 실측 확보/세부 미완료: PC Cold LCP 516ms, 모바일 Cold LCP 6272ms/TBT 634ms(3회 lab 중앙값), 이미지 4건 합계 472.8KiB. PERF1 반응형 이미지 출시 전 우선, PERF2/3 조회·초기화는 정합성/실측 근거 후 선택. 사용자 추가 지시 전 신규 개발·설정 변경·발행 금지.

**2026-12-19 후속 출시 준비 통합:** [Boyacto 선별 통합·검수 기준](LAUNCH_READINESS_INTEGRATION_2026-12-19.md) 우선. 최신 RP-3 main `ae2db0e` 기반으로 People 공개 사진 등록/철회 UX·저장 충돌·파일 확인 기록, Studio TSV/서식/undo, 읽기 전용 공개 권한 감시 및 도메인 URL 일치 도구를 통합한다. 코드 후보와 CI/병합/배포 상태는 live HEAD에서 확인. 실제 photo_url migration/사진 공개, Auth 가입 차단·최초 관리자/MFA, DB/Storage 실권한 및 DNS 변경은 미실행·개별 승인. RP-4 원문/JSON/사용자 시안 수용 및 RP-5A/B/C·L0~L6 유지. 원본 PDF 한정 예외 외 실제 검수 자료 공개 금지.

**2026-12-19 #51/#54 후속 실행 기준:** [RP-3 수정·RP-4 수용 인수인계](RP3_RP4_REVIEW_HANDOFF.md). #51 `a09b7ab` 문서 검수 및 CI SUCCESS, main `670d22c`에 병합; Antigravity의 RP-1/2 7/7 자동 검수 보고는 기록으로 수용하되 비공개 원문/JSON 전수 대조와 사용자 시각 수용은 PENDING. #54는 기준선·비강조 범용 기능 및 리뷰 보완 후보(명시적 기준선 문법, 하위 호환, 축·접근성·편집/저장 회귀); 실제 병합/배포·CI 상태는 live 확인. RP-4 4/4는 Antigravity 보고, 상세 실자료 증거/사용자 통합 시안 검수 대기. 다음 작업은 RP-4 수용 및 RP-5A/B/C 운영 준비(개별 승인), RP-6 발행 별도 승인. 이전 Antigravity 대기 지침은 이 사용자 승인 범위의 검수/수정/병합을 막지 않으며, 추가 개발·운영 변경을 자동 승인하지 않는다.

**2026-12-19 작업 조정:** 사용자가 Antigravity에서 #51 보완 및 후속 개발을 진행하기로 했으므로 이 문서 정리 후 별도 개발을 시작하지 않는다. 다음 요청 때 최신 main/PR HEAD·CI와 실제 비공개 검수 증거를 먼저 확인, 기존 변경과 충돌/중복 여부 및 잔여 단계 브리핑 후 승인받은 범위만 실행. #51을 임의 병합/변경하지 않는다. [문서 탐색 지도](DOCUMENTATION_INDEX.md).

**2026-12-19 후속 기준 — 보안 자문·실자료 진행 최신화:** [RP-5 운영 보안·도메인 실행 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md) 우선 적용. main `bb4a7ae` CI/Pages SUCCESS, Draft [#51](https://github.com/pchjesus/sfc-website/pull/51) `ee0a0cc` CI/preview SUCCESS, RP-1/2 자동 검수 보고 완료·최종 수용 대기(비공개 JSON/화면·원문 대조·저장 복구 확인 필요). 운영 DB 읽기 전용 예비 확인: CMS RLS 6/6, Auth/관리자/게시물/미디어 0, sfc-media public, photo_url 없음, 보안 advisor warning 이상 0. main 보호/Rulesets 없음. 자문상 공개 가입 활성은 독립 미확인. RP-5A(가입·MFA·초대/allowlist·main 보호·파일 정책), RP-5B(H0/PERF0), RP-5C(실 JWT/RLS/Storage/복구·독립 보안), 선택적 H1/H2-D(도메인)를 구분. 운영 설정 및 도메인 변경, 실제 발행·PR #51 병합은 이 문서 승인 범위 밖.

**2026-12-19 후속 승인 — 원본 참고자료 예외:** 사용자 공개 저장소 등록 승인에 따라 첫 번째 16페이지 최종 결과보고서 1부만 [GitHub 참고 원본 PDF](https://github.com/pchjesus/sfc-website/blob/a21cde97798466f6988f26ae63b88aa9eac0c01e/reference/research/study-sangsaeng-plus-final-report.pdf)에 보관한다. 브랜치 `reference/pre-foundation-report`, 경로 `reference/research/study-sangsaeng-plus-final-report.pdf`, 원본 Git blob `2a5014353093058eb1bc590e5430e3ef5769b1c2`, SHA-256 `62fd387ef8cb1f86005f5653ead51174dbb011204a083650d57615edc64e5388` (833,853 bytes). 이 파일은 공개 저장소에서 접근 가능하나 Pages 배포 브랜치 main에는 넣지 않는다. 기존 비공개 원본 금지 규칙의 **이 파일 한정 예외**이며, 다른 제출본·검수 JSON·개인정보·미승인 자료는 여전히 공개 금지. 공식 홈페이지 Research 발행, Supabase 등록, L0~L6 및 공동저자/프로그램 권리 확인은 별개이며 RP 구현 착수도 미승인. 다음 작업자는 위 고정 링크에서 원본을 얻어 해시를 확인할 수 있다.

**2026-12-19 후속 결정:** 실제 동일 연구의 두 PDF 판본을 비공개로 수령했다. 첫 콘텐츠는 SFC 창립 전 스터디상생플러스 선행 연구 사례이며 SFC 자체 연구 실적과 구별한다. [RP-1~RP-6 실행 명세](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md)가 향후 변환·검수·공개 순서의 정본이다. v3.0은 L0~L6를 충족한 선행 연구 공개 및 홈페이지 정식 출시로 정의한다. 실제 자체 연구는 학회 활동 이후 별도 발행한다. 이 문서는 계획 승인만 의미하며 RP-1~RP-6 착수·운영 변경·공개 권리/발행 승인은 아직 아니다.

> 복사 가능한 새 채팅용 브리프. **먼저 현재 저장소를 확인하고, 진행 범위를 보고한 뒤 시작**한다. 이 문서가 연결된 대화에서 유효한 인프라 결정을 변경하지 않는다.

## 새 채팅에 붙여 넣을 프롬프트

SFC(Sangmyung Financial Club) 홈페이지 개발을 이어서 진행한다.

**GitHub**: `pchjesus/sfc-website`
**운영 사이트**: https://pchjesus.github.io/sfc-website/
**Studio**: https://pchjesus.github.io/sfc-website/admin.html
**확정 아키텍처**: 정적 공개 사이트·Studio와 CI/CD는 **GitHub Pages** 유지, 백엔드는 **Supabase PostgreSQL(콘텐츠·연구/인물 메타데이터) + Auth(관리자 인증) + Storage(승인된 연구 PDF·운영진 사진·공개 첨부)**. Cloudflare 등 별도 호스팅으로 이전·비교할 계획 없음. `www.sfc-research.co.kr`은 아직 구매·DNS 연결되지 않은 자체 도메인 후보. 실 PDF·개인사진·비공개 자료를 공개 GitHub 저장소/PR/Actions artifacts에 저장하지 말 것.

**현재 검증된 기능 기준선(2026-12-19 문서 정리 이전):** `main` `f86b2ac3f913b7cccb95a7cac0e31d674bd5f94c`, [main QA](https://github.com/pchjesus/sfc-website/actions/runs/50438400077) 및 [Pages](https://github.com/pchjesus/sfc-website/actions/runs/50438398969) SUCCESS. 이후 이 문서 정리용 PR이 병합되었다면 **새로운 main HEAD/Actions SHA를 먼저 재확인**할 것. R0–R8, RH-A–F 코드, NAV-10, [Studio B++ #45](https://github.com/pchjesus/sfc-website/pull/45)(실시간 분할 미리보기, 표 행/열 강조, 가로/세로 막대, JSON으로 새 임시글, 안전한 재편집), [People #47](https://github.com/pchjesus/sfc-website/pull/47)(운영진 약력, 이미지 복사 억제 보조 기능)까지 코드/모의 QA/Pages 완료. 원형 PR #44·#46은 각각 후속 코드에 통합되었으며 중복 구현 금지. 실제 운영진 사진·`photo_url` DB migration/Storage 업로드 UI는 미완료.

**최신 정본 문서 (먼저 읽기):**
1. [Release baseline](RELEASE_BASELINE_2026-12-19.md) — 완료/미완료·운영 구조·출시 순서.
2. [V3 roadmap](V3_ROADMAP.md) — 현재 v3.0 → v3.1~3.4.
3. [Release gates](V3_RELEASE_PREPARATION.md) — L0~L6의 증거/NOT RUN.
4. [Research pipeline](RESEARCH_PIPELINE_NEXT_STEPS.md) — 원문 PDF→외부 AI→RI JSON→Studio 신규 임시글→Reader/원문 검수.
5. [H0–H4](OWNERSHIP_AND_HANDOVER_ROADMAP.md) · [PERF0–4](PERFORMANCE_AND_EFFICIENCY_ROADMAP.md) — H0/PERF0 읽기 전용 감사 우선, **현 Pages 유지**.
6. [Current baseline](CURRENT_BASELINE.md) · [People release](PEOPLE_PHOTO_PROTECTION_RELEASE.md).
7. [RP-1~RP-6 선행 연구 탑재 실행 명세](PRE_FOUNDATION_RESEARCH_PUBLICATION_ROADMAP.md) — 우선 정본, 문서 승인만 완료.

**다음 개발 목표 — 출시 전 실제 준비 및 진단:**

- **우선 A:** 사용자 승인 후 [RP-4H 보완](RESEARCH_HARNESS_HARDENING_ROADMAP_2026-12-19.md) H1 재현 → H2 표/파서 및 H3 검수·발행 안전 → H4 필요한 표시/Reader → H5 비공개 실자료 재검증 → H6 수용. #51/#54/#55 재개발 금지. 별도 원저자·권리 확인, 실제 보고서 두 변환본 혼합 금지.
- **우선 B (병행 가능):** 승인 후 RP-5A 공개 가입 차단·최초 관리자/MFA/보호/파일 정책, H0 잔여 확인 및 PERF0 상세 trace 확보 → PERF1 반응형 이미지 우선 → PERF2/3 제한적 조회·초기화 개선. 실제 운영 변경 별도 승인.
- **우선 C:** RP-5C 실 JWT/RLS/Storage·파일 철회/복구 및 독립 보안 검토. 도메인 H1/H2-D는 확정/구매 승인 후 TXT 인증→Pages Custom domain→DNS→HTTPS→주소/redirect→회귀→검색 등록. 운영 쓰기·도메인·계정은 각각 별도 승인.
- **마지막 v3.0:** 창립 전 선행 연구의 PDF 공개/웹 출판 허가 및 공식 홈페이지 콘텐츠 발행(창립 이후 SFC 자체 연구 실적과 구분), 익명 Reader·PDF 직접 접근/모바일/비공개 취소, DEMO 정리. 콘텐츠 발행 승인과 코드 merge/배포 승인은 완전히 분리. 출시 후 자료가 쌓이면 v3.1 Library, v3.2 편집 운영·파일 백업·다중 관리자, v3.3 실제 구성원 사진, v3.4 공유 링크/SEO/접근성 진행.
- **RI 0.4:** 사이트 내부에서 바로 PDF AI 분석하는 기능은 아직 없음. 외부 AI+JSON 경로의 실제 정확도·비용·데이터 취급 결과를 본 뒤 필요할 때만 검토.

**중요한 경계:** 현재 mock CI 통과 ≠ 실제 인증/DB/권한/파일 보안 통과. People 이미지는 우클릭·드래그 억제 UI이지 DRM이 아님. 현재 공개 Supabase Storage의 직접 파일 URL은 게시물을 내렸다고 반드시 철회되지 않으므로 비공개/공개 자료 분리 및 폐기/동의 철회 경로 필요. 실제 PDF/개인사진과 비밀키는 공개 GitHub에 올리지 않음. 사용자 명시적 승인 없이 운영 계정·DB/Storage·DNS·실제 콘텐츠 게시 금지.

**시작 방식:** 먼저 live GitHub `main` HEAD·최근 PR/이슈·CI/Pages 실행을 확인하고 위 최신 문서와 구현/계획 차이를 요약한 다음, 지금 수행할 최소 작업과 검수/승인 게이트를 제시해 줘. 이미 완료한 Studio/NAV/People 코드를 다시 개발하지 마. 진단·보고서 검수는 가능한 범위에서 작업하되, 실제 계정/권한·저장·발행 같은 위험한 실행 전에는 승인을 받아. 이 대화와 동일한 간결한 한국어 반말, 구현 후 정적/브라우저 QA→main/Pages SHA 추적 원칙을 유지해.

## 인수인계 파일과 실행 기록

- 기준 PR: [Studio #45](https://github.com/pchjesus/sfc-website/pull/45), [People #47](https://github.com/pchjesus/sfc-website/pull/47).
- 예전 #35 Studio 편의 이슈와 #44 UI 후보는 #45로 흡수되어 종료 확인. #48 병합 main `f0149c0e5133133f8125f925f163ec98292ccb1f`의 [CI](https://github.com/pchjesus/sfc-website/actions/runs/50440909283)/[Pages](https://github.com/pchjesus/sfc-website/actions/runs/50440908106) SUCCESS.
- 이번 문서 정리로 설정/API/DB/파일/도메인/계정은 실제 변경하지 않는다. 코드를 변경하는 다음 PR/운영 변경의 범위와 회귀검증을 분리한다.
