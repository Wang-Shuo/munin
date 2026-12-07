// 向 IndexNow（Bing / ChatGPT Search / Yandex / DuckDuckGo 等）批量提交站点地图中的公开 URL。
// 用法：
//   node scripts/indexnow.mjs            # 读取 dist/sitemap.xml 并提交
//   node scripts/indexnow.mjs --remote   # 从线上 https://aimunin.com/sitemap.xml 读取并提交
//   node scripts/indexnow.mjs --dry-run  # 仅打印将要提交的负载，不发网络请求
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const args = new Set(process.argv.slice(2));
const dryRun = args.has('--dry-run');
const useRemote = args.has('--remote');

const configSrc = readFileSync(resolve(root, 'src/config.ts'), 'utf8');
const key = process.env.INDEXNOW_KEY || configSrc.match(/indexNowKey:\s*'([^']+)'/)?.[1] || '';
if (!key) {
  console.error('✗ 未配置 indexNowKey（请在 src/config.ts 或环境变量 INDEXNOW_KEY 中设置）');
  process.exit(1);
}

const host = 'aimunin.com';
const sitemapPath = resolve(root, 'dist/sitemap.xml');

let xml = '';
if (!useRemote && existsSync(sitemapPath)) {
  xml = readFileSync(sitemapPath, 'utf8');
} else {
  const res = await fetch(`https://${host}/sitemap.xml`);
  if (!res.ok) {
    console.error(`✗ 拉取线上 sitemap.xml 失败：HTTP ${res.status}`);
    process.exit(1);
  }
  xml = await res.text();
}

const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
if (!urlList.length) {
  console.error('✗ sitemap.xml 中未找到任何 URL');
  process.exit(1);
}

const payload = {
  host,
  key,
  keyLocation: `https://${host}/${key}.txt`,
  urlList,
};

if (dryRun) {
  console.log(`✓ [dry-run] IndexNow 准备提交 ${urlList.length} 个 URL（keyLocation: ${payload.keyLocation}）`);
  console.log(urlList.slice(0, 6).join('\n') + (urlList.length > 6 ? `\n... 共 ${urlList.length} 条` : ''));
  process.exit(0);
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(payload),
});

if (res.ok || res.status === 202) {
  console.log(`✓ IndexNow 已接收 ${urlList.length} 个 URL（HTTP ${res.status}）`);
} else {
  const body = await res.text().catch(() => '');
  console.error(`✗ IndexNow 提交失败：HTTP ${res.status} ${body}`);
  process.exit(1);
}
