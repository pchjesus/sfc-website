import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname,join} from "node:path";
import {pathToFileURL} from "node:url";

// Anonymous, bounded read-only smoke monitor. No privileged keys or response bodies in logs.
// Empty results cannot establish policy correctness; RP-5C seeded real JWT tests remain mandatory.
export function classify(result){
  if(result.status===200&&Array.isArray(result.body))return result.body.length?"FAIL":"INCONCLUSIVE_EMPTY";
  if([401,403].includes(result.status)&&result.body?.code==="42501")return "PASS_DENIED";
  return "ERROR";
}
export async function inspect(get,now=new Date()){
  const checks=[
    ["project response","/rest/v1/cms_site_settings?select=key&limit=1",r=>r.status===200&&Array.isArray(r.body)?"PASS":"ERROR"],
    ["public sign-up disabled","/auth/v1/settings",r=>r.status!==200?"ERROR":r.body?.disable_signup===true?"PASS":r.body?.disable_signup===false?"FAIL":"ERROR"],
    ["anonymous sign-ins disabled","/auth/v1/settings",r=>r.status!==200?"ERROR":r.body?.external?.anonymous===false?"PASS":r.body?.external?.anonymous===true?"FAIL":"UNVERIFIED"],
    ["anonymous admins","/rest/v1/cms_admins?select=user_id&limit=1",classify],
    ["anonymous revisions","/rest/v1/cms_post_revisions?select=id&limit=1",classify],
    ["anonymous unpublished","/rest/v1/cms_posts?select=id&status=neq.published&limit=1",classify],
    ["anonymous future scheduled","/rest/v1/cms_posts?select=id&scheduled_at=gt."+encodeURIComponent(now.toISOString())+"&limit=1",classify],
    ["anonymous soft deleted","/rest/v1/cms_posts?select=id&deleted_at=not.is.null&limit=1",classify]
  ];
  const result=[];
  for(const [name,path,judge] of checks){try{result.push({name,status:judge(await get(path))});}catch(_){result.push({name,status:"ERROR"});}}
  return result;
}
export function hasFailure(results){return results.some(x=>x.status==="FAIL"||x.status==="ERROR");}
async function main(){
  const root=join(dirname(fileURLToPath(import.meta.url)),"..");
  const config=readFileSync(join(root,"js/cms-config.js"),"utf8");
  const url=/url:\s*"(https:\/\/[a-z0-9]+\.supabase\.co)"/.exec(config)?.[1];
  const key=/publishableKey:\s*"(sb_publishable_[A-Za-z0-9_-]+)"/.exec(config)?.[1];
  if(!url||!key)throw Error("Public project configuration missing");
  const results=await inspect(async path=>{
    const response=await fetch(url+path,{headers:{apikey:key},signal:AbortSignal.timeout(15000),redirect:"error"});
    let body=null;try{body=await response.json();}catch(_){}
    return {status:response.status,body};
  });
  for(const item of results)console.log(item.status+" "+item.name);
  console.log("Read-only smoke monitor; INCONCLUSIVE_EMPTY/UNVERIFIED are not policy PASS. RP-5C real JWT/Storage tests remain mandatory.");
  process.exitCode=hasFailure(results)?1:0;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)main().catch(()=>{console.error("ERROR live smoke monitor");process.exitCode=1;});
