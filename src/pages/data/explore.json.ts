import type { APIRoute } from 'astro';
import { langOf } from '../../i18n';
import { buildExploreArchive } from '../../lib/explore-archive';

// 漫游页完整交互数据，与 HTML 分离以支持浏览器缓存并控制页面体积。
export const GET: APIRoute = ({ url }) => {
  const lang = langOf(url.pathname);
  return new Response(JSON.stringify(buildExploreArchive(lang)), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
