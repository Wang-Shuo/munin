import { defineConfig } from 'astro/config';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** 站点源码与数据里出现过的全部字符 */
function usedCodepoints() {
  const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
  const set = new Set();
  for (const f of walk('src')) for (const ch of readFileSync(f, 'utf8')) set.add(ch.codePointAt(0));
  return set;
}

/**
 * 中文字体按 unicode-range 切成了约 100 片，浏览器只下载用到的那几片；
 * 但全部 @font-face 声明本身有 170KB，会阻塞渲染。构建时只保留内容里实际用到的切片，
 * 并去掉旧式 woff 回退（现代浏览器都支持 woff2）。新增内容用到新字时，下次构建会自动带上。
 */
function trimFontFaces() {
  let used;
  return {
    name: 'trim-font-faces',
    enforce: 'pre',
    transform(code, id) {
      const cleanId = id.split('?')[0];
      if (!/@fontsource\/[^/]+\/[\w-]+\.css$/.test(cleanId)) return;
      let out = code.replace(/,\s*url\([^)]+\.woff\)\s*format\('woff'\)/g, '');
      if (cleanId.includes('noto-serif-sc')) {
        used ??= usedCodepoints();
        const [head, ...faces] = out.split('@font-face');
        const keep = [];
        for (const face of faces) {
          const m = face.match(/unicode-range:\s*([^;]+);/);
          if (!m) {
            keep.push(face);
            continue;
          }
          const ranges = m[1].split(',').map((r) => {
            const [a, b = a] = r.trim().replace(/^U\+/i, '').split('-');
            return [parseInt(a, 16), parseInt(b, 16)];
          });
          const hits = [...used].filter((c) => ranges.some(([lo, hi]) => c >= lo && c <= hi)).sort((x, y) => x - y);
          if (!hits.length) continue;
          // 把这一片的 unicode-range 收窄到实际用到的字，声明体积随之缩小
          const runs = [];
          for (const c of hits) {
            const last = runs[runs.length - 1];
            if (last && c === last[1] + 1) last[1] = c;
            else runs.push([c, c]);
          }
          const range = runs.map(([lo, hi]) => (lo === hi ? `U+${lo.toString(16)}` : `U+${lo.toString(16)}-${hi.toString(16)}`)).join(',');
          keep.push(face.replace(m[0], `unicode-range: ${range};`));
        }
        out = [head, ...keep].join('@font-face');
      }
      return { code: out, map: null };
    },
  };
}

// 正式域名（用于 RSS、分享卡片、sitemap 与 canonical 链接）
export default defineConfig({
  site: 'https://aimunin.com',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  vite: { plugins: [trimFontFaces()] },
});
