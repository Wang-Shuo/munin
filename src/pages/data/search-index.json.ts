import type { APIRoute } from 'astro';
import { getData } from '../../lib/data';
import { eventSearchText } from '../../lib/search';

// 两个入口、两种语言都能按任一语言的正文查找。保留旧 URL 与按事件编号查表的格式。
export const GET: APIRoute = () => {
  const zh = getData('zh'), en = getData('en');
  const index = Object.fromEntries(zh.events.map(e => {
    const fields = [eventSearchText(e, 'zh', zh.threadBySlug), eventSearchText(en.eventById.get(e.id)!, 'en', en.threadBySlug)];
    return [String(e.id), [...new Set(fields)].join('|')];
  }));
  return Response.json(index);
};
