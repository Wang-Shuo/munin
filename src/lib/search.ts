// 大事记跨语种检索索引生成器：构建时输出为独立的 search-index.json，避免把 ~77KB 检索文本内联到 chronicle HTML DOM 中。
import { categoryLabel } from '../config';
import { type ChronicleEvent, hostOf, type ThreadWithEvents } from './data';
import { type Lang } from '../i18n';

export const normSearch = (s: string): string => s.toLowerCase().replace(/[\s\-._·・/—–]+/g, '');

export function eventSearchText(e: ChronicleEvent, lang: Lang, threadBySlug: Map<string, ThreadWithEvents>): string {
  const category = categoryLabel(e.category, lang);
  const tags = e.threads.map((slug) => threadBySlug.get(slug)?.title).filter((x): x is string => !!x);
  const verifyWord = lang === 'en' ? 'unverified' : '待核实';
  const dateNoteWord = lang === 'en' ? 'date note' : '日期说明';
  const echoWord = lang === 'en' ? 'echo' : '当年回响';

  return [
    e.title,
    e.altSearch,
    e.summary,
    e.note,
    e.echo && `${echoWord} ${e.echo.who} ${e.echo.quote}`,
    category,
    ...tags,
    e.date,
    e.sources.map(hostOf).join(' '),
    e.verify && `${verifyWord} ${e.verify}`,
    e.dateNote && `${dateNoteWord} ${e.dateNote}`,
  ]
    .filter((x): x is string => !!x)
    .map(normSearch)
    .join('|');
}
