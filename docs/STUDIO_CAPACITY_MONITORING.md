# SFC Studio — 용량 운영 권고 및 사용량 계기판 설계

**2026-12-21 적용 상태:** #68 main `7dcf56df48ca3857fbf4100cb65402bdb59c348e` 및 Pages SUCCESS. 공개 7탭/Reader 진행선과 Studio 용량 안내 배포 완료. 최종 후보 전체 CI/Preview SUCCESS. 실시간 계기판은 v3.0.2 후보(미구현/운영 RPC 미적용); 직전 읽기 전용 관측은 DB 클러스터 27.87 MB, 프로젝트 파일 0.833853 MB. 공식 청구기간/조직 사용량과 다르며 현재값 보장 아님. [출시 기록](V3_LAUNCH_RECORD_2026-12-20.md).

## 1. 현재 운영 권고

- Free 표준 DB 500 MB/프로젝트, 파일 Storage 1 GB(조직 사용량) 별도. Free 디스크 2 GB 및 95% read-only 안전장치는 DB 500 MB 한도와 별개. 조직 Fair Use 및 청구기간 평균·대시보드 측정 지연을 고려한다. 공식 문서: https://supabase.com/docs/guides/platform/database-size , https://supabase.com/docs/guides/platform/billing-on-supabase , https://supabase.com/docs/guides/platform/manage-your-usage/storage-size .
- 학기 말/분기 점검, 70% 확인, 85% 정리 계획 및 보호된 백업, 95% 즉시 담당자 점검. 내부 임의 임계치이며 서비스의 실제 한도/제한 시점·요금 예측 아님. 연령만으로 공식 연구 자동 삭제 금지. 예: 6개월 이상 방치 초안/휴지통은 검토 후보(유지 필요·법적/학술적 보존 정책 확인); 불필요한 수정 이력은 책임자 검토; 중복/미참조 PDF·사진은 참조·동의·공개 철회 확인. 운영 데이터 임의 삭제 없음. 
- 정리 전 JSON 백업·원본 파일 별도 보관·비공개 검수 파일·복원 가능성 확인. 기존 JSON export 20MiB/테이블 10k 행 제한, 실제 복원 아님. 공간 증가 시 H3 백업 확장 선행. 삭제 후 dead tuples와 인덱스 등으로 물리 DB 크기는 즉시 감소하지 않을 수 있음; 자동 vacuum FULL 금지. 파일은 Storage API/관리 UI에서 제거, storage.objects 메타데이터 직접 삭제 금지. 비공개/soft delete는 파일 URL 철회 아님.

## 2. 후속: 관리자 전용 읽기 계기판 (승인 전 미구현)

- Accounts → Data / Capacity에 DB 및 파일 Storage 2개의 작은 원형 사용량 게이지. 표시: 사용량/기준 한도, %/남은 공간, 측정 시각, 출처(라이브 SQL snapshot vs 공식 조직/기간 지표), 70/85/95% 문자 상태 및 권고. 공식 한도 단위와 실제 프로젝트/조직 플랜 확인; DB 클러스터 전체와 현재 DB만의 값 혼동 금지. 미지원/권한/오류/미측정은 '확인 불가'와 공식 Dashboard 링크, 0%로 표시 금지. 100% 초과 값은 수치 그대로, 링은 100% 제한. 시각 외 텍스트 및 색 외 상태, mobile 360px, reduced motion.
- 구현 후보: 비밀 키 없는 현재 Supabase client + 좁은 read-only RPC(정확히 1회 조회, 수동 새로고침; 페이지 진입 자동 폴링 없음). Supabase 공식 Database Reports와 같은 `sum(pg_database_size(datname))` 집계, CMS 테이블별 `pg_total_relation_size`는 진단용 별도 값(합산 중복 방지). Storage 객체 metadata size 총합은 프로젝트 snapshot, 누락/오류 별도; 공식 조직/기간 사용량과 구분. DB 500MB와 Storage 1GB의 공식 단위/요금제 확인 전 잠정 기준임을 표시. 필요 시 실제 Dashboard 기반 수동 조회 안내.
- 권한: 먼저 invoker 방식으로 권한·집계 가능 범위를 시험. 전체 클러스터/모든 객체 집계에 권한 상승이 필요한 경우 비공개 schema의 최소 SECURITY DEFINER 함수 + 공개 SECURITY INVOKER 좁은 wrapper 후보, 고정 search_path 및 fully qualified 참조, auth.uid()와 기존 DB 관리자 allowlist 검사, PUBLIC/anon 실행권 제거 및 필요한 authenticated grant만, 일반 인증 계정은 함수 내부에서 거부. 별도 보안 리뷰·승인 후 migration; 조회는 aggregate 수치만, 파일명/본문/계정정보/토큰 반환 금지. 서비스 역할 키/Management API PAT를 Pages에 넣거나 공식 Dashboard scraping 금지.
- 실제 관리자/비관리자/익명 JWT로 허용/거부 및 로그아웃 후 늦은 응답 폐기 검증. RPC 미적용/timeout/오류/한도 변경/수치 초과·0/일부 missing/복구 흐름. 4폭 mock 및 실제 대시보드 비교, RPC 빈도·RLS/권한/계정 회수 검증, advisor. 운영 적용은 RP-5C 잔여 검증 이후 별도 사용자 승인. 자동 삭제·정기 실행·운영 정책 변경 없음.

## 3. 스크롤 공통 UX

기존 주황 2px 헤더 하단 선 유지. 공개 7탭 및 공용 Reader에서 실제 document scroll position / scrollable range를 사용한다. 스크롤 여유 1px 이하는 숨김, 0~100% clamp, 탭 전환/복원/리사이즈/비동기 본문 높이 변경에 갱신. rAF 병합 및 ResizeObserver 사용. 모바일 메뉴, Hero 진행바, 일정 단계 표시 및 Reader 레이아웃 변경 없음. 합성 4폭 회귀로 각 경로 상/중/하단·높이 변경 검사.