import type { APIRoute } from 'astro';

// 自动随 astro.config.mjs 里的 site 生成 Sitemap 地址，并屏蔽分享卡渲染页
export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL('https://aimunin.com');
  const sitemap = new URL('/sitemap.xml', base).href;
  const body = `User-agent: *
Allow: /
Disallow: /og/
Disallow: /en/og/
Disallow: /*?*

Sitemap: ${sitemap}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
