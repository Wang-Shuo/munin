// 构建索引、快速搜索和大事记筛选共用同一套规则。
const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\s\-._·・/—–]+/g, '');

// 只合并同一名称的写法，保留后面的型号，如「深度求索 R1」和「千问 3.5」。
const aliases: Record<string, string> = {
  深度求索: 'deepseek', 通义千问: 'qwen', 千问: 'qwen', 文心一言: 'ernie', 豆包: 'doubao', 可灵: 'kling',
  月之暗面: 'moonshot', 字节跳动: 'bytedance', 阿里巴巴: 'alibaba', 智谱: 'zhipu', 百度: 'baidu',
  谷歌: 'google', 微软: 'microsoft', 英伟达: 'nvidia', 苹果: 'apple', 亚马逊: 'amazon',
};
const aliasPattern = new RegExp(Object.keys(aliases).join('|'), 'g');
const foldAliases = (s: string) => s.replace(aliasPattern, name => aliases[name]);
export const normSearch = (s: string) => foldAliases(normalize(s));

// 同时保留原文，避免折叠别名后无法检索中文片段。
export function indexText(s: string) {
  const raw = normalize(s);
  const key = foldAliases(raw);
  return raw === key ? raw : raw + '|' + key;
}

/** #e102、e102 和 #102 只查固定编号。纯数字另外保留日期、型号等正文匹配。 */
function searchEventId(key: string) {
  const match = key.match(/^(?:#e?|e)(\d+)$/);
  return match ? Number(match[1]) : null;
}

// 先识别独立日期，再处理型号中的标点。否则 2025.1.20 和 2025.12.0 会变成同一个前缀。
export function parseSearchQuery(raw: string) {
  const input = raw.normalize('NFKC').trim();
  const key = normSearch(input);
  const id = searchEventId(key);
  const suggestedId = /^\d+$/.test(input) ? Number(input) : null;
  const compact = input.replace(/\s+/g, '');
  const match = compact.match(/^(\d{4})年(\d{1,2})月(?:(\d{1,2})日?)?$/)
    ?? compact.match(/^(\d{4})[./-](\d{1,2})(?:[./-](\d{1,2}))?$/)
    ?? compact.match(/^(\d{4})(\d{2})(\d{2})$/);
  let date = '';
  let invalidDate = false;
  if (match) {
    const [, year, month, day] = match;
    const ym = year + '-' + month.padStart(2, '0');
    date = day ? ym + '-' + day.padStart(2, '0') : ym;
    const last = new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate();
    invalidDate = Number(month) < 1 || Number(month) > 12 || (day !== undefined && (Number(day) < 1 || Number(day) > last));
  }
  return {
    key, suggestedId, invalidDate, needsIndex: !!key && id === null && !date,
    // 日期无效或当天没有事件时，仍可放宽到该月。
    suggestedMonth: date.length === 10 ? date.slice(0, 7) : '',
    matches(eventId: number, eventDate: string, index: string) {
      if (id !== null) return eventId === id;
      if (date) return !invalidDate && eventDate.startsWith(date);
      return eventId === suggestedId || index.includes(key);
    },
  };
}
