# 출시 전 실측 점검과 도메인 연결 순서 (2026-12-19)

`main` `f0149c0` 기준으로 운영 사이트와 운영 Supabase를 **읽기만** 해서 확인했다. 계정 생성, 쓰기, 설정 변경은 하지 않았다.

## 1. 실측 결과

| 확인 | 결과 | 의미 |
| --- | --- | --- |
| `/auth/v1/settings` 의 `disable_signup` | **`false` (공개 가입 켜짐)** | 화면에 가입 버튼이 없어도, 프런트에 공개된 publishable key 로 누구나 가입 API 를 부를 수 있다. 문서의 "일반 회원 가입이 없는 구조"는 화면 기준이고 실제 설정과 다르다. |
| 익명으로 `cms_admins`, `cms_post_revisions` 읽기 | 권한 오류(42501) | 막혀 있다. |
| 익명으로 미공개 `cms_posts` 읽기 | 0건 | 막혀 있다. |
| 익명으로 보이는 공개 글·운영진·세션 | 각 0건 | 운영 DB에 공개 콘텐츠가 아직 없다. 사이트에 보이는 연구는 DEMO 다. |
| `cms_people.photo_url` | 컬럼 없음(42703) | 사진 SQL 후보가 미적용이라는 문서 내용과 같다. 화면은 사진 없는 카드로 정상 동작한다. |
| 사이트 응답 헤더 | `strict-transport-security` 있음, 서울(ICN) 캐시 | HTTPS 와 CDN 은 GitHub Pages 가 이미 제공한다. |

`node scripts/live-public-guard.mjs` 가 위 다섯 가지를 다시 확인한다(2026-12-19 결과 4/5, 실패 1 = 공개 가입). `.github/workflows/live-public-guard.yml` 이 월·목요일에 같은 점검을 돌린다. 이 요청은 무료 Supabase 프로젝트가 일주일 동안 조용해 일시정지되는 것도 막는다. 공개 저장소에 60일 동안 커밋이 없으면 GitHub 가 예약 실행을 끄므로, 학기와 방학이 시작할 때 Actions 화면에서 켜져 있는지 본다.

### 소유자가 대시보드에서 할 일 (코드로 못 함)

1. Supabase → Authentication → Sign In / Providers → **Allow new users to sign up 끄기**. 관리자는 Users → Invite user 로 추가한다.
2. GitHub, Supabase, 도메인 등록업체 계정에 **2단계 인증** 켜기. 사이트의 진짜 열쇠는 이 세 계정이다.
3. 끈 뒤 `node scripts/live-public-guard.mjs` 가 5/5 인지 확인한다.

## 2. Cloudflare 가 보안에 필요 없는 이유

- 로그인, DB, PDF·사진 파일은 브라우저가 `*.supabase.co` 와 직접 주고받는다. 사이트 앞에 Cloudflare 를 두어도 이 경로는 지나가지 않는다.
- Cloudflare 가 지키는 것은 정적 HTML·CSS·JS 인데, 저장소가 공개라 이미 누구나 볼 수 있는 파일이다.
- 지켜야 할 것은 Supabase 설정(가입 끄기, RLS, Storage 공개 범위)과 계정 세 개의 2단계 인증이다.

## 3. `www.sfc-research.co.kr` 연결 순서

2026-12-19 `.kr` 레지스트리 DNS 조회에서 `sfc-research.co.kr` 은 NXDOMAIN 이었다(등록 기록 없음). 실제 구매 가능 여부는 등록업체 결제 화면에서 확인한다.

홍보물·QR·검색 등록에 주소가 퍼지기 전에 연결한다. 연결 뒤에는 옛 주소가 새 주소로 넘어가지만, 저장소 이름이나 소유자가 바뀌면 옛 주소는 끊긴다. 새 주소는 저장소가 옮겨도 그대로다.

1. **구매**: 졸업 뒤에도 넘겨줄 수 있는 학회 공용 계정으로 사고, 자동 연장과 2단계 인증을 켠다.
2. **GitHub 도메인 인증**: 계정 Settings → Pages → Add a domain → 안내된 TXT 레코드(`_github-pages-challenge-<계정>`)를 DNS 에 넣고 Verify. 남이 같은 도메인을 다른 저장소에 붙이는 것을 막는다.
3. **DNS 레코드** (등록업체 DNS 관리):
   - `www` CNAME → `pchjesus.github.io` (저장소 이름은 넣지 않는다)
   - `@` A → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
4. **저장소 설정**: Settings → Pages → Custom domain 에 `www.sfc-research.co.kr` → DNS 확인과 인증서 발급을 기다린 뒤 **Enforce HTTPS** 켜기. 브랜치 배포라 GitHub 가 `CNAME` 파일을 main 에 커밋한다. DNS 가 준비되기 전에 `CNAME` 파일을 먼저 넣지 않는다.
5. **코드 주소 교체**: `npm run site-url -- https://www.sfc-research.co.kr/` 한 번으로 canonical, og:url, JSON-LD, robots, sitemap, SEO 후보 기본값 여섯 곳이 바뀐다. `npm test` 가 여섯 곳이 다르면 실패한다.
6. **Supabase 인증 주소**: Authentication → URL Configuration 의 Site URL 을 새 주소로, Redirect URLs 에 `https://www.sfc-research.co.kr/admin.html` 추가. 옛 주소는 한동안 남긴다. 빠뜨리면 비밀번호 재설정 메일 링크가 새 주소로 돌아오지 않는다.
7. **실제 확인**: 옛 주소 → 새 주소 이동, 7개 탭, Studio 로그인, 비밀번호 재설정 메일, PDF 열기, 카카오톡 안 브라우저.
8. **마지막**: Google Search Console, 네이버 서치어드바이저 등록과 홍보.

DNS 반영과 인증서 발급은 보통 몇 시간, 길면 하루가 걸린다.

## 4. 예시 보고서 JSON 가져오기 실측

2026-12-09에 만든 GS 보고서 RI 0.1 JSON(원문 대조 불일치 0)을 현재 `main` Studio(mock)에 넣었다. 파일은 비공개로 보관하고 저장소에 넣지 않았다.

- 형식 검사 오류 0, 경고 1(AI 검토 항목 44건 안내)
- 새 임시글로 적용: 본문 글자 그대로, 저장 요청은 `status: draft` 1건, 공개 요청 0
- Reader 미리보기: 표 18개, 막대 9개, 1440px·390px 에서 페이지 가로 넘침 없음

남은 것은 출판 허가(표지 실명 포함), 최종본 여부 확인, 실제 Studio 에서 임시저장 후 공개 전환이다.
