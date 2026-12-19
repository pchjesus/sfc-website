import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,writeFileSync,copyFileSync,mkdirSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
const root=fileURLToPath(new URL("../",import.meta.url)),tmp=mkdtempSync(join(tmpdir(),"sfc-url-"));
const files=["index.html","robots.txt","sitemap.xml","scripts/research-seo-candidate.mjs","scripts/site-url.mjs"];
try{
 mkdirSync(join(tmp,"scripts"));
 for(const file of files)copyFileSync(join(root,file),join(tmp,file));
 const run=arg=>spawnSync(process.execPath,[join(tmp,"scripts/site-url.mjs"),arg],{encoding:"utf8"});
 const original=Object.fromEntries(files.map(file=>[file,readFileSync(join(tmp,file),"utf8")]));
 const initial=run("--check");assert.equal(initial.status,0,initial.stderr);
 const old=initial.stdout.trim().split(": ").at(-1);
 const target="https://test-only.example.invalid/";
 assert.equal(run(target).status,0);assert.match(run("--check").stdout,/test-only\.example\.invalid/);
 assert.equal(run(old).status,0);for(const file of files)assert.equal(readFileSync(join(tmp,file),"utf8"),original[file]);
 assert.notEqual(run("http://test-only.example.invalid/").status,0);
 assert.notEqual(run("https://test-only.example.invalid/?q=1").status,0);
 writeFileSync(join(tmp,"robots.txt"),original["robots.txt"].replace(old,target));
 const before=readFileSync(join(tmp,"index.html"),"utf8");assert.notEqual(run(target).status,0);assert.equal(readFileSync(join(tmp,"index.html"),"utf8"),before);
}finally{rmSync(tmp,{recursive:true,force:true});}
console.log("PASS site URL isolated change/rollback, invalid input and inconsistent-base refusal");
