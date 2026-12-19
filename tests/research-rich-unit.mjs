import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const scope={};
vm.runInNewContext(fs.readFileSync("js/research-rich.js","utf8"),scope);
const rich=scope.SFC_RESEARCH_RICH;
assert.equal(rich.version,"0.1");

const input=[
  "# 연구 질문",
  "회사마다 효과는 다르게 나타날 수 있다.",
  "",
  ":::metrics 핵심 발견",
  "할인율 | 5.59% | 연구 모형 기준",
  "회사 수 | 5 | 합성 예시",
  ":::end",
  "## 기업별 결과",
  "| 회사 | 민감도 | 관측치 |",
  "| --- | ---: | ---: |",
  "| TEST A | -14.3 | 118 |",
  "| TEST B | -6.7 | 118 |",
  "",
  ":::bars 비교 그래프",
  "TEST A | -14.3 | 합성 예시",
  "TEST B | -6.7 | 합성 예시",
  "TEST C | 2.5 | 합성 예시",
  ":::end",
  ":::note 해석 주의",
  "연관성은 인과관계가 아니다.",
  ":::end",
  "> 본 문단은 연구자의 인용문이 아닌 테스트 문장이다.",
  "- 항목 하나",
  "- 항목 둘",
  "1. 첫째",
  "2. 둘째",
  ":::formula 계산식",
  "EV = FCFF / (WACC - g)",
  ":::end"
].join("\n");
const parsed=rich.parse(input);
assert.equal(parsed.issues.length,0);
assert.equal(parsed.blocks.find(x=>x.type==="metrics").values.length,2);
assert.equal(parsed.blocks.find(x=>x.type==="bars").values[0].value,-14.3);
assert.equal(parsed.blocks.find(x=>x.type==="bars").values[2].value,2.5);
assert.equal(parsed.blocks.find(x=>x.type==="table").rows.length,2);
assert.ok(parsed.blocks.some(x=>x.type==="note"));
assert.ok(parsed.blocks.some(x=>x.type==="formula"));
assert.equal(parsed.blocks.filter(x=>x.type==="item").length,2);
assert.equal(parsed.blocks.filter(x=>x.type==="ordered-item").length,2);
assert.equal(parsed.blocks.filter(x=>x.type==="heading").length,2);

const malicious=rich.parse("## <img src=x onerror=alert(1)>\n| key | value |\n| --- | --- |\n| <script> | javascript:alert(1) |");
assert.equal(malicious.blocks[0].text,"<img src=x onerror=alert(1)>");
assert.equal(malicious.blocks[1].rows[0][0],"<script>");
assert.equal(rich.parse(":::bars broken\nA | no-number\n:::end").issues.length,1);
assert.ok(rich.parse(":::metrics open\nA | 1").issues.length);
assert.ok(rich.parse("| a | b |\n|---|---|\n| 1 | 2 | 3 |").issues.length);
const longBody=rich.parse("a".repeat(70000));
assert.equal(longBody.blocks.length,1);
assert.equal(longBody.blocks[0].text,"a".repeat(70000));
assert.equal(longBody.source,"a".repeat(70000));
assert.equal(longBody.ok,false);
assert.ok(longBody.issues.some(x=>x.includes("50,000")));
const excessive=[":::metrics",...Array(15).fill("TEST | 1"),":::end"].join("\n");
assert.equal(rich.parse(excessive).blocks[0].type,"paragraph");
assert.ok(rich.parse(excessive).blocks[0].text.includes("TEST | 1"));
assert.ok(rich.parse(excessive).issues.length);
const invalidBars=rich.parse(":::bars Test\nInvalid | NaN\n:::end");
assert.equal(invalidBars.blocks[0].type,"paragraph");
assert.ok(invalidBars.issues.length);
const bigTable=["| A | B |","| --- | --- |",...Array.from({length:61},(_,i)=>"| "+i+" | "+i+" |")].join("\n");
assert.equal(rich.parse(bigTable).blocks[0].type,"paragraph");
assert.ok(rich.parse(bigTable).issues.some(x=>x.includes("표 행")));
const invalidCells=rich.parse("| A | B |\n| --- | --- |\n| 1 | 2 | 3 |");
assert.equal(invalidCells.blocks[0].type,"paragraph");
assert.ok(invalidCells.issues.length);
const tooManyBars=[":::bars Many",...Array.from({length:17},(_,i)=>"Test "+i+" | "+i),":::end"].join("\n");
assert.equal(rich.parse(tooManyBars).blocks[0].type,"paragraph");
assert.equal(rich.parse(tooManyBars).ok,false);
assert.equal(parsed.ok,true);
const overNote=rich.parse(":::note Details\n"+"z".repeat(3001)+"\n:::end");
assert.equal(overNote.blocks[0].type,"paragraph");
assert.equal(overNote.ok,false);
const overTitle=rich.parse(":::metrics "+"A".repeat(141)+"\nK | 2\n:::end");
assert.equal(overTitle.blocks[0].type,"paragraph");
assert.ok(overTitle.issues.length);
const manyColumns=["| "+Array.from({length:9},(_,i)=>"H"+i).join(" | ")+" |","| "+Array.from({length:9},()=> "---").join(" | ")+" |","| "+Array.from({length:9},()=> "0").join(" | ")+" |"].join("\n");
assert.ok(rich.parse(manyColumns).issues.some(x=>x.includes("열")));

console.log("PASS research-rich: general blocks, bounded data, invalid input, text-only content");

// Precision and malformed content are rejected visibly, never normalized into wrong numbers.
for(const v of ["NaN","Infinity","1e3","12,34","9007199254740993","0."+"0".repeat(350)+"1"]){
 const raw=":::bars Precision\nA | "+v+"\n:::end",out=rich.parse(raw);
 assert.equal(out.ok,false,v);assert.equal(out.blocks[0].text,raw);
 assert.equal(out.diagnostics[0].line,1);
}
for(const v of ["-0.2500","+0.1",".5","0"]){
 const out=rich.parse(":::bars Values\nA | "+v+"\n:::end");
 assert.equal(out.ok,true);assert.equal(out.blocks[0].values[0].rawValue,v);
}
assert.equal(rich.parse(null).ok,false);
assert.equal(rich.parse({toString(){throw Error("must not coerce");}}).ok,false);
const nested=":::note outer\n:::metrics inner\nA | 1\n:::end\n:::end";
assert.equal(rich.parse(nested).ok,false);assert.ok(rich.parse(nested).blocks[0].text.includes(":::metrics"));
const escaped=rich.parse("| A | B |\n| --- | --- |\n| x\\|y | z\\\\ |" );
assert.equal(escaped.ok,true);assert.equal(escaped.blocks[0].rows[0][0],"x|y");
assert.equal(escaped.blocks[0].rows[0][1],"z\\");
console.log("PASS RH-A: precision, raw preservation, issue locations, malformed and escaped input");


const leftTable=":::table-column\n| 항목 | 2024 | 2025 |\n| --- | --- | --- |\n| 매출액 | 100 | 125 |\n| 순이익 | 9 | 14 |\n:::end";
const leftParsed=rich.parse(leftTable);
assert.equal(leftParsed.ok,true,"column-highlighted table parses");
assert.equal(leftParsed.blocks[0].type,"table");
assert.equal(leftParsed.blocks[0].layout,"column");
assert.equal(leftParsed.blocks[0].rows[1][2],"14");
assert.equal(rich.parse("| A | B |\n| --- | --- |\n| x | y |").blocks[0].layout,undefined,"legacy table layout unchanged");
const verticalChart=":::bars-vertical TEST · %\n상승 | +4.20 | TEST\n하락 | -3.500 | TEST\n:::end";
const verticalParsed=rich.parse(verticalChart);
assert.equal(verticalParsed.ok,true);
assert.equal(verticalParsed.blocks[0].type,"bars");
assert.equal(verticalParsed.blocks[0].orientation,"vertical");
assert.deepEqual(JSON.parse(JSON.stringify(verticalParsed.blocks[0].values.map(x=>x.rawValue))),["+4.20","-3.500"]);
assert.equal(rich.parse(":::bars TEST\nA | 1\n:::end").blocks[0].orientation,undefined,"legacy bars orientation unchanged");
for(const wrong of [":::table-column\n| A | B |\n| --- | --- |\n| 1 | 2 | 3 |\n:::end",":::table-column\nnot a table\n:::end",":::bars-vertical TEST\nA | NaN\n:::end"]){
 const out=rich.parse(wrong);assert.equal(out.ok,false,"invalid style block fails closed");
 assert.equal(out.blocks[0].type,"paragraph","invalid source remains visible");
 assert.equal(out.blocks[0].text,wrong,"raw source is not lost");
}
console.log("PASS Research presentation: opt-in row/column table emphasis and signed vertical bars; legacy unchanged");

const refMuted=":::bars-vertical TEST · KRW\n::ref 100 | 기준선 예시\n시나리오 A | 220 | 유의\n시나리오 B | -45 | 비유의 | muted\n:::end";
const refParsed=rich.parse(refMuted);
assert.equal(refParsed.ok,true,"reference line and muted bar parse");
assert.equal(refParsed.blocks[0].reference.value,100);
assert.equal(refParsed.blocks[0].reference.rawValue,"100");
assert.equal(refParsed.blocks[0].reference.label,"기준선 예시");
assert.equal(refParsed.blocks[0].values[0].muted,undefined);
assert.equal(refParsed.blocks[0].values[1].muted,true);
for(const badRef of [
 ":::bars TEST\n::ref NaN | 오류\nA | 1\n:::end",
 ":::bars TEST\n::ref 10 | 첫번째\n::ref 20 | 중복\nA | 1\n:::end",
 ":::metrics TEST\n::ref | 10 | 메트릭불가 | reference\nA | 1\n:::end",
 ":::bars TEST\nA | 1 | 설명 | unknown\n:::end"
]){
 const out=rich.parse(badRef);
 assert.equal(out.ok,false,"invalid ::ref or 4th column fails closed");
 assert.equal(out.blocks[0].text,badRef,"raw source preserved on error");
}
console.log("PASS RP-3: optional ::ref reference line and muted bar parsing with fail-closed validation");

// Explicit marker is disjoint from every legacy-valid two/three-column row.
for(const legacy of [":::bars TEST\n::ref | 10 | 설명\n:::end",":::bars TEST\n::ref 10 | 20\n:::end",":::metrics TEST\n::ref 10 | 기존 값\n:::end"]){
 const out=rich.parse(legacy);assert.equal(out.ok,true);assert.equal(out.blocks[0].reference,undefined);assert.ok(out.blocks[0].values[0].label.startsWith("::ref"));
}
const explicit=rich.parse(":::bars TEST\n::ref | -200 | 123 | reference\n::ref | 10 | 설명 | muted\n:::end");
assert.equal(explicit.ok,true);assert.equal(explicit.blocks[0].reference.value,-200);assert.equal(explicit.blocks[0].reference.label,"123");assert.equal(explicit.blocks[0].values[0].label,"::ref");assert.equal(explicit.blocks[0].values[0].muted,true);
assert.equal(rich.parse(":::bars TEST\n::ref | 1 | A | reference\n::ref 2 | B\nX | 1\n:::end").ok,false);
console.log("PASS RP-3 legacy reserved labels, explicit disambiguation and signed reference");

for(const broken of ["| A | B |\n| x | y |","| A | B |\n| --- |\n| x | y |","| A | B |\n| --- | --- |\n| x |","| --- | --- |\n| x | y |"]){
  const result=rich.parse("intro\n"+broken+"\nend");
  assert.equal(result.ok,false);
  assert.equal(result.diagnostics.length,1);
  assert.equal(result.diagnostics[0].line,2);
  assert.equal(result.diagnostics[0].endLine,1+broken.split("\n").length);
  assert.equal(result.blocks[1].type,"paragraph");
  assert.equal(result.blocks[1].text,broken);
}
for(const prose of ["A | B\nC | D","| A | B |","| A | B |\n| --- | --- |\n| x\\|y | |"]){
  assert.equal(rich.parse(prose).ok,true);
}
console.log("PASS B04/B07 table ranges and literal pipes");
