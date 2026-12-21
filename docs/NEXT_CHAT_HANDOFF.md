# SFC — 다음 채팅 인수인계 (2026-12-21)

[D4 적용·원복 절차](D4_DEVELOPER_ACTIVATION_RUNBOOK.md) 준비 중 · 운영 SQL 및 실계정 이전 NOT RUN. #72 완결과 첫 운영진 로그인 입증 후 별도 승인 필요. RP-5C, MFA, 백업복원, Boyacto, 지원서 경계, v3.1~3.4, PERF2·3, H0~H4는 기존 계획 유지.

**2026-12-21 v3.0.2 통합 검증 기준:** #69 문서 PR은 main `379ee5b`에 병합됐다. #70 안정화 후보 `c69494b`의 [필수 CI 17종](https://github.com/pchjesus/sfc-website/actions/runs/50661992970) 및 [Preview QA](https://github.com/pchjesus/sfc-website/actions/runs/50661993051)는 SUCCESS. 수동 용량 조회, 완전/부분/오류 구분, 수정 이력 포함 참조 보호와 읽기 전용 정리 권고를 구현했다. 통합 후보는 별도 CI 및 Pages 배포 확인으로 운영 여부를 판정한다. 운영 RPC 설치 및 실 JWT 6가지 시험은 NOT RUN이며 별도 승인 필요; MFA·RP-5C·백업/복원 잔여 및 v3.1~3.4/PERF2/3 계획 유지. 자동 삭제 없음.

**2026-12-21 운영 기준 — v3.0 공식 출시 및 v3.0.1 통합 완료:** [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md) 우선. 기능 기준 main `7dcf56df48ca3857fbf4100cb65402bdb59c348e`, #66/#67/#68 MERGED, #68 최종 후보 CI/Preview SUCCESS, [Pages #50655123530](https://github.com/pchjesus/sfc-website/actions/runs/50655123530) SUCCESS; [병합 후 CI #50655125058](https://github.com/pchjesus/sfc-website/actions/runs/50655125058) SUCCESS. Reader 타이포그래피/부제 분리, 기본 임시 세션의 홈페이지 이동 로그아웃(로그인 유지 선택 시 유지), 공개 7탭/Reader 스크롤 진행선, Studio 계정 관리 용량 안내 적용. 첫 선행 연구 1건 및 PDF 발행 완료. RP-4/L4~L6 수용·발행은 출시 기록 기준; RP-5A/C는 일부 완료, MFA·비관리자 JWT·권한 회수·격리 복원 잔여. 당시 운영본은 용량 안내만 제공했으며 #70 통합 검증은 상단 기준을 따른다. PERF1 실배포 측정 완료, PERF2/3 v3.1+ 이관. 실제 운영진/교육/모집 등록·사진 컬럼·도메인 선택 별도 승인. 아래 출시 전 기록·SHA·미착수/차단 표기는 당시 이력이며 현황은 본 기준과 live HEAD 우선.

## 새 채팅에 붙여 넣을 프롬프트

SFC(Sangmyung Financial Club) 공식 홈페이지 운영·개발을 이어서 진행한다.

- GitHub: `pchjesus/sfc-website` / [운영 홈페이지](https://pchjesus.github.io/sfc-website/) / [Studio](https://pchjesus.github.io/sfc-website/admin.html).
- [첫 공개 연구](https://pchjesus.github.io/sfc-website/#post-3bbac3c1-a7b6-4436-ab49-9058dc47deb5): 창립 전 선행 연구 사례로 SFC 자체 연구 실적과 구분.
- GitHub Pages + Supabase PostgreSQL/Auth/Storage 유지. Cloudflare 이전 없음. 자체 도메인 미확정·선택 사항.
- 기능 기준 `7dcf56df48ca3857fbf4100cb65402bdb59c348e`; 최신 live main/PR/Actions부터 확인. #66 출시 문서, #67 Reader/자동 로그아웃, #68 스크롤/용량 안내 모두 병합·배포. 기존 R0~R8/RH/RI/NAV/Studio/People/RP-4H/PERF1 재개발 금지.

### 먼저 읽을 정본
[AGENTS](../AGENTS.md), [문서 지도](DOCUMENTATION_INDEX.md), [출시·패치 기록](V3_LAUNCH_RECORD_2026-12-20.md), [현재 기준](CURRENT_BASELINE.md), [전체 로드맵](V3_ROADMAP.md), [운영자 안내](STUDIO_OPERATOR_GUIDE.md), [용량 계기판](STUDIO_CAPACITY_MONITORING.md), [RP-5 실행 명세](RP5_SECURITY_AND_DOMAIN_RUNBOOK.md), [출시 게이트](V3_RELEASE_PREPARATION.md), [성능](PERFORMANCE_AND_EFFICIENCY_ROADMAP.md), [인수인계](OWNERSHIP_AND_HANDOVER_ROADMAP.md).

### 다음 작업 후보 (사용자 별도 승인)

1. 운영 보안 우선: GitHub/Supabase MFA 및 복구 수단, 비관리자 인증 JWT/권한 회수·실제 Storage/복구 잔여 시험. 기존 가입 차단/최초 관리자/main 보호는 출시 기록과 실제 관측을 구분. 공개 가입 및 익명 로그인 설정은 필요 시 재조회. 보호 우회 금지. 유출 비밀번호 보호 경고와 플랜 지원 확인.
2. v3.0.2 후보: 관리자 전용 DB/Storage 용량 원형 계기판(읽기 전용 최소 권한 RPC, 합성 및 실역할 검증, 실제 migration 별도 승인). 기존 안내는 이미 배포, 자동 삭제 금지. 오래된 공개 연구 우선 보존, 초안/이력/휴지통/고아 파일은 백업·참조 확인 후 승인받아 정리.
3. 운영진/교육과정/모집 실데이터 등록(공개 동의). 사진 업로드 UI는 구현, `photo_url` 운영 migration 미적용. 사진 실제 등록·컬럼 적용 별도 승인; 일괄 NULL/DROP 롤백 금지. 자체 도메인 D0~D7 선택.
4. v3.1 Library/PERF2·3: 실제 수요/측정 근거에 따라 검색·조회·초기화 개선, exact count/서버 페이지네이션 유지. v3.2 서버 검수 강제/감사/격리 복원, v3.3 실제 People 사진, v3.4 SEO/접근성/도메인. RI 0.4 직접 AI 분석은 별도 비용·보안 검토 이후.

### 작업 경계
현재 사이트는 운영 중이다. 문서의 과거 미착수·출시 차단 표기는 당시 기록이며 출시·패치 기록 우선. 실제 운영 변경, 계정 생성/권한, SQL/Storage/DNS, 콘텐츠 발행·삭제는 별도 승인. 실자료는 승인된 첫 공개 PDF/웹 기사 범위 외 공개 저장소/Pages/CI 로그 및 artifact에 업로드하지 않는다. 원본 PDF는 기존 승인 reference 브랜치와 공개 Storage에 한정; 검수 JSON·실명/미승인 자료·비밀키 공개 금지. 기존 RI 0.1 및 #59 로컬 검수 번들 보존, 서버 강제 미구현·직접 API 우회 가능성은 별도 운영 통제. 모의 QA와 실환경 권한 검증 구분, 파일 비공개 전환 ≠ 직접 URL 철회. 최신 main/PR/CI 확인 → 최소 작업 → 별도 PR → 필수 전체 CI → 병합 → Pages SHA 확인. 한국어 반말로 결과와 잔여 작업 보고.
