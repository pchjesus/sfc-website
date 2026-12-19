import {readFileSync, writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname, join} from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const URL_PATTERN = "https://[^\"'<>\\s]+?/";
const places = [
  {file: "index.html", label: "canonical", pattern: `(<link rel="canonical" href=")(${URL_PATTERN})(")`},
  {file: "index.html", label: "og:url", pattern: `(<meta property="og:url" content=")(${URL_PATTERN})(")`},
  {file: "index.html", label: "JSON-LD url", pattern: `("alternateName":"SFC","url":")(${URL_PATTERN})(")`},
  {file: "robots.txt", label: "robots Sitemap", pattern: `(Sitemap: )(${URL_PATTERN})(sitemap\\.xml)`},
  {file: "sitemap.xml", label: "sitemap loc", pattern: `(<loc>)(${URL_PATTERN})(</loc>)`},
  {file: "scripts/research-seo-candidate.mjs", label: "SEO candidate base", pattern: `(base=")(${URL_PATTERN})(")`}
];

function normalize(value) {
  let parsed;
  try { parsed = new URL(value); } catch { throw new Error(`주소 형식이 아닙니다: ${value}. https://www.example.kr/ 처럼 적으세요.`); }
  if (parsed.protocol !== "https:" || parsed.port || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error(`https 주소만 쓸 수 있고 계정·물음표·# 부분은 넣을 수 없습니다: ${value}`);
  }
  return parsed.origin + (parsed.pathname.endsWith("/") ? parsed.pathname : parsed.pathname + "/");
}

function read() {
  return places.map(place => {
    const text = readFileSync(join(root, place.file), "utf8");
    const matches = [...text.matchAll(new RegExp(place.pattern, "g"))];
    if (matches.length !== 1) throw new Error(`${place.file} 의 ${place.label} 주소를 정확히 한 곳에서 찾지 못했습니다(${matches.length}곳). 이 파일의 해당 줄을 직접 확인하세요.`);
    return {...place, url: matches[0][2]};
  });
}

function check() {
  const found = read();
  const urls = [...new Set(found.map(place => place.url))];
  if (urls.length !== 1) {
    const list = found.map(place => `  ${place.file} ${place.label}: ${place.url}`).join("\n");
    throw new Error(`공개 주소가 파일마다 다릅니다. node scripts/site-url.mjs <새 주소> 로 한 번에 바꾸세요.\n${list}`);
  }
  if (normalize(urls[0]) !== urls[0]) throw new Error(`공개 주소는 https 로 시작하고 / 로 끝나야 합니다: ${urls[0]}`);
  return urls[0];
}

function set(next) {
  const target = normalize(next);
  check(); // Refuse inconsistent old values before rewriting.
  for (const file of [...new Set(places.map(place => place.file))]) {
    const path = join(root, file);
    let text = readFileSync(path, "utf8");
    for (const place of places.filter(item => item.file === file)) {
      text = text.replace(new RegExp(place.pattern), (_, before, __, after) => before + target + after);
    }
    writeFileSync(path, text);
  }
  return check();
}

const argument = process.argv[2];
try {
  if (!argument || argument === "--check") console.log(`PASS site URL is consistent in ${places.length} places: ${check()}`);
  else console.log(`site URL set in ${places.length} places: ${set(argument)}`);
} catch (error) {
  console.error(`FAIL site URL: ${error.message}`);
  process.exit(1);
}
