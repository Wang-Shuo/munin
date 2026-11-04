import type { APIRoute } from 'astro';
import { getData } from '../../lib/data';
import { isScored, verdictLabel } from '../../config';
import { langOf } from '../../i18n';

// 英文版：verdict 用英文，中文原话的英译放在 translation（中文版的 zh 是英文原话的中译）。
// scored：是否计入记分；不计分的是无法检验的，或者不是预测的（kind：pledge 自我承诺、rhetorical 反问）
export const GET: APIRoute = ({ url }) => {
  const lang = langOf(url.pathname);
  const list = getData(lang).predictions.map(({ speaker, zh, ...p }) =>
    lang === 'en' ? { ...p, verdict: verdictLabel(p.verdict, lang), scored: isScored(p), translation: zh } : { ...p, scored: isScored(p), zh },
  );
  return new Response(JSON.stringify(list, null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
