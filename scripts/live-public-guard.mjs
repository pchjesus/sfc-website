import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const config = readFileSync(join(root, "js/cms-config.js"), "utf8");
const url = /url:\s*"(https:\/\/[a-z0-9]+\.supabase\.co)"/.exec(config)?.[1];
const key = /publishableKey:\s*"(sb_publishable_[A-Za-z0-9_-]+)"/.exec(config)?.[1];
if (!url || !key) {
  console.error("FAIL live guard: js/cms-config.js 에서 공개 Supabase 주소와 publishable key 를 읽지 못했습니다.");
  process.exit(1);
}

const headers = {apikey: key, Authorization: `Bearer ${key}`};
async function get(path) {
  const response = await fetch(url + path, {headers, signal: AbortSignal.timeout(15000)});
  let body = null;
  try { body = await response.json(); } catch { body = null; }
  return {status: response.status, body};
}
const deniedOrEmpty = result => [401, 403].includes(result.status) || result.body?.code === "42501" || (result.status === 200 && Array.isArray(result.body) && result.body.length === 0);

const checks = [
  {
    name: "Supabase 프로젝트 응답 (일주일 넘게 조용하면 무료 프로젝트가 일시정지됨)",
    run: async () => (await get("/rest/v1/cms_site_settings?select=key&limit=1")).status === 200,
    fix: "Supabase 대시보드에서 프로젝트가 Paused 인지 보고 Restore 하세요."
  },
  {
    name: "공개 회원가입 꺼짐",
    run: async () => (await get("/auth/v1/settings")).body?.disable_signup === true,
    fix: "Supabase 대시보드 Authentication → Sign In / Providers 에서 'Allow new users to sign up' 을 끄세요. 관리자는 Users → Invite user 로 추가합니다."
  },
  {
    name: "익명 사용자가 관리자 목록을 못 읽음",
    run: async () => deniedOrEmpty(await get("/rest/v1/cms_admins?select=user_id&limit=1")),
    fix: "cms_admins 의 anon 권한과 RLS 정책을 확인하세요."
  },
  {
    name: "익명 사용자가 수정 이력을 못 읽음",
    run: async () => deniedOrEmpty(await get("/rest/v1/cms_post_revisions?select=id&limit=1")),
    fix: "cms_post_revisions 의 anon 권한과 RLS 정책을 확인하세요."
  },
  {
    name: "익명 사용자에게 미공개 글이 안 보임",
    run: async () => deniedOrEmpty(await get("/rest/v1/cms_posts?select=id&status=neq.published&limit=1")),
    fix: "cms_posts 의 공개 읽기 정책이 status = 'published' 만 허용하는지 확인하세요."
  }
];

let failed = 0;
for (const check of checks) {
  let ok = false;
  try { ok = await check.run(); } catch { ok = false; }
  if (ok) console.log(`PASS ${check.name}`);
  else { failed++; console.log(`FAIL ${check.name} → ${check.fix}`); }
}
console.log(`live public guard: ${checks.length - failed}/${checks.length} passed (읽기만 함, 쓰기·계정 생성 없음)`);
process.exit(failed ? 1 : 0);
