// 构建索引、快速搜索和大事记筛选共用同一套规则。
export const normSearch = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\s\-._·・/—–]+/g, '');

/** #e102、e102 和 #102 指向固定编号。纯数字仍用于查日期、型号。 */
function searchEventId(key: string) {
  const match = key.match(/^(?:#e?|e)(\d+)$/);
  return match ? Number(match[1]) : null;
}

// 先识别独立日期，再处理型号中的标点。否则 2025.1.20 和 2025.12.0 会变成同一个前缀。
export function parseSearchQuery(raw: string) {
  const input = raw.normalize('NFKC').trim();
  const key = normSearch(input);
  const id = searchEventId(key);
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
    key, invalidDate, needsIndex: !!key && id === null && !date,
    matches(eventId: number, eventDate: string, index: string) {
      if (id !== null) return eventId === id;
      if (date) return !invalidDate && eventDate.startsWith(date);
      return index.includes(key);
    },
  };
}
