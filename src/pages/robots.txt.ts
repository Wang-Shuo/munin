import type { APIRoute } from 'astro';
import { LANGS, localePath } from '../i18n';

// 限制漫游与组合筛选的地址空间。追踪参数与少量图表视图允许抓取，归并到页面的 canonical。
const stateKeys = {
  '/explore/': ['event', 'thread', 'story'],
  '/chronicle/': ['core', 'video', 'cat', 'thread', 'q', 'sort'],
  '/data/': ['event'],
};
export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://aimunin.com');
  const sitemap = new URL('/sitemap.xml', base).href;
  const rules = LANGS.flatMap(lang => Object.entries(stateKeys).flatMap(([path, keys]) => {
    const url = localePath(lang, path);
    return keys.flatMap(key => [`Disallow: ${url}?${key}=`, `Disallow: ${url}?*&${key}=`]);
  }));
  const body = `User-agent: *
Allow: /
Disallow: /og/
Disallow: /en/og/
${rules.join('\n')}

Sitemap: ${sitemap}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
