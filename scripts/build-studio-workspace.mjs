import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const out=['preview/developer-studio-demo.html','preview/studio-review/index.html'];
const css=['css/cms.css','css/research-rich.css','css/motion.css','css/integrated.css'].map(read).join('\n');
const sources=['tests/fixtures/supabase-mock.js','tests/fixtures/studio-workspace-data.js','js/cms-core.js','js/research-rich.js','js/research-editor.js','js/research-importer.js','js/cms-admin.js','js/cms-backup.js','js/cms-usage.js','js/cms-studio.js','tests/fixtures/studio-workspace-controls.js'];
export function build(){
  let html=read('admin.html');
  html=html.replace(/<link\b[^>]*>/gi,'').replace(/<script\b[^>]*\bsrc="[^"]+"[^>]*><\/script>/gi,'');
  html=html.replace('<head>',"<head>\n<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src 'none'; connect-src 'none'; object-src 'none'; frame-src blob:; base-uri 'none'; form-action 'none'\">");
  html=html.replace('</head>','<style>'+css+'\n</style>\n</head>');
  html=html.replace('<body>','<body><div class="studio-preview-banner"><strong>DEMO / 검토용 Studio · 가상 데이터 · 실제 DB 연결 없음</strong><div><button id="previewSwitch" type="button">개발자 / 관리자 전환</button> <button id="previewReset" type="button">모의 데이터 초기화</button></div></div><div id="studioPreviewBootIssue" role="alert" hidden style="background:#fff5ed;border-left:4px solid #b96d51;color:#603d32;padding:18px 24px;font-size:13px;line-height:1.8;white-space:pre-wrap"></div><noscript><div role="alert" style="padding:18px;background:#fff5ed;color:#603d32">미리보기에 JavaScript가 필요합니다. 스크립트를 허용하거나 파일을 다운로드하여 브라우저에서 열어 주세요.</div></noscript>');
  html=html.replace(/href="[^"]*"/g,'href="#"').replace('모든 게시 작업은 데이터베이스에 저장됩니다.','이 미리보기의 게시 작업은 브라우저 메모리에만 저장됩니다.').replace('id="devRelease">확인 전','id="devRelease">MOCK ONLY');
  const script=sources.map(read).join('\n;\n');
  if(/<\/script/i.test(script))throw Error('unsafe script closing token');
  // This diagnostic runs before the bundled application and works offline.
  // If a preview host blocks inline scripts, the noscript message remains visible.
  const diagnostic = [
    '(() => {',
    '  const box=document.getElementById("studioPreviewBootIssue");',
    '  const error=message=>{if(box){box.hidden=false;box.textContent="Studio 미리보기 실행 실패: "+message+"\\n이 파일은 외부 DB 없이 실행되는 테스트용 HTML입니다. 외부 미리보기 서비스에서 열리지 않으면 GitHub Raw 파일을 내려받아 직접 열어 주세요.";}};',
    '  window.addEventListener("error",event=>error(event.message||"JavaScript 실행 오류"));',
    '  window.addEventListener("unhandledrejection",event=>error(event.reason?.message||String(event.reason||"Promise 오류")));',
    '  window.setTimeout(()=>{if(!["studioPanel","studioLogin","studioSetup","studioReset"].some(id=>{const e=document.getElementById(id);return e&&!e.hidden;}))error("초기화가 완료되지 않았습니다.");},4500);',
    '})();'
  ].join("\n");
  return html.replace('</body>','<script>\n'+diagnostic+'\n</script><script>\n'+script+'\n</script></body>');
}
const content=build();
for(const path of out){if(process.argv.includes('--check')){if(read(path)!==content)throw Error('stale preview: '+path);}else writeFileSync(new URL(path,root),content);}
console.log('PASS deterministic, isolated Studio workspace');
