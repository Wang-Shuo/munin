// 重新生成通用备用卡片。日常页面的分享图随 astro build 自动生成。
// 把 dist/ 用一个临时的静态服务器跑起来，在 1200×630 视口里截取 /og/ 与 /en/og/，
// 存成 public/og.png 与 public/og-en.png。下次构建时它们会被复制进 dist/。
//
// 需要 Playwright（不在本项目依赖里，免得每次安装都下载浏览器）：
//   npm i -D playwright && npx playwright install chromium
// 或者用别处已装好的：PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs npm run og
// 浏览器不在默认位置时，用 CHROMIUM_PATH 指定可执行文件。
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const dist = join(root, 'dist');

let playwright;
try {
  playwright = await import(process.env.PLAYWRIGHT_MODULE ?? 'playwright');
} catch {
  console.error('没有找到 Playwright。安装：npm i -D playwright && npx playwright install chromium');
  console.error('或者指定已装好的模块：PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs npm run og');
  process.exit(1);
}
try {
  await stat(join(dist, 'og', 'index.html'));
} catch {
  console.error('dist/ 里没有 /og/ 页面，先运行 npm run build。');
  process.exit(1);
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (p.endsWith('/')) p += 'index.html';
  const file = join(dist, p);
  if (!file.startsWith(dist)) return res.writeHead(403).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;

const { chromium } = playwright.default ?? playwright;
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, colorScheme: 'light' });
  for (const [path, out] of [
    ['/og/', 'public/og.png'],
    ['/en/og/', 'public/og-en.png'],
  ]) {
    await page.goto(base + path, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: join(root, out), clip: { x: 0, y: 0, width: 1200, height: 630 } });
    console.log(`${path} → ${out}`);
  }
} finally {
  await browser.close();
  server.close();
}
