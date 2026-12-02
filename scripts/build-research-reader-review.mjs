import {readFileSync,writeFileSync} from "node:fs";
const root=new URL("../",import.meta.url);
const read=path=>readFileSync(new URL(path,root),"utf8");
const source="preview/research-harness/index.html";
const output="preview/research-reader-review.html";
let html=read(source);
html=html.replace(/<link rel="stylesheet" href="\.\.\/\.\.\/css\/([a-z0-9-]+\.css)">/g,(_match,name)=>{
  const css=read("css/"+name);
  if(/<\/style/i.test(css))throw Error("Unsafe style closing token in "+name);
  return "<style>\n"+css+"\n</style>";
});
html=html.replace(/<script src="\.\.\/\.\.\/js\/([a-z0-9-]+\.js)"><\/script>/g,(_match,name)=>{
  const js=read("js/"+name);
  if(/<\/script/i.test(js))throw Error("Unsafe script closing token in "+name);
  return "<script>\n"+js+"\n</script>";
});
if(/<(?:link|script)[^>]+(?:src|href)="\.\.\/\.\./.test(html))throw Error("Bundle still references external files");
if(process.argv.includes("--check")){
  if(read(output)!==html)throw Error("Stale review HTML: "+output);
}else writeFileSync(new URL(output,root),html);
console.log("PASS Research Reader offline review HTML is deterministic and network-independent");
