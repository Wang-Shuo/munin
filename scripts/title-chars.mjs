// 故事页标题用到的汉字和标点。validate-data 用它检查缺字，title-font.py 用它生成子集。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const read = (path) => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');
const wide = (text) => [...text].filter((c) => c.codePointAt(0) > 0x2e7f);

/** 字 -> 最先用到它的标题 */
export function titleChars() {
  const found = new Map();
  const add = (title) => { for (const c of wide(title)) if (!found.has(c)) found.set(c, title); };
  for (const s of YAML.parse(read('data/stories.yaml'))) {
    for (const text of [s.question, s.ending?.heading, s.afterword?.heading, ...(s.parts ?? []).map((p) => p.heading)]) {
      add((text?.zh ?? '').replaceAll('*', ''));
    }
  }
  // 模板里写死的标题。
  for (const [, title] of read('pages/index.astro').matchAll(/<h1>(.*?)<\/h1>/gs)) add(title);
  for (const [, title] of read('pages/stories/[slug].astro').matchAll(/<h2[^>]*>(.*?)<\/h2>/gs)) add(title);
  for (const [, title] of read('components/StoryCode.astro').matchAll(/title: t\(\{ zh: '([^']+)'/g)) add(title);
  for (const file of ['TokenBill', 'Laundry']) {
    for (const [block] of read(`components/pairs/${file}.astro`).matchAll(/<(h3|dd|strong)\b.*?<\/\1>/gs)) {
      for (const [, title] of block.matchAll(/zh: ?['`]([^'`]+)['`]/g)) add(title.replace(/\$\{.*?\}/g, ''));
    }
  }
  return found;
}

if (fileURLToPath(import.meta.url) === process.argv[1]) process.stdout.write([...titleChars().keys()].join(''));
