// 构建索引、快搜和大事记共用。型号里的点和连字符只在日期识别之后折叠。
const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\s\-._·・/—–]+/g, '');

const aliases: Record<string, string> = {
  深度求索: 'deepseek', 通义千问: 'qwen', 千问: 'qwen', 文心一言: 'ernie', 豆包: 'doubao', 可灵: 'kling',
  月之暗面: 'moonshot', 字节跳动: 'bytedance', 阿里巴巴: 'alibaba', 智谱: 'zhipu', 百度: 'baidu', 面壁智能: 'modelbest',
  谷歌: 'google', 微软: 'microsoft', 英伟达: 'nvidia', 苹果: 'apple', 亚马逊: 'amazon',
  // 读者常用的另一种说法。查询和索引同时替换，正文不用为检索改写。
  深度伪造: 'deepfake', 深伪: 'deepfake', 换脸: 'deepfake', 电力: '用电', 能耗: '用电', 耗电: '用电',
  无人驾驶: '自动驾驶', 无人车: '自动驾驶', 下线: '停服', 停止服务: '停服',
};
const aliasPattern = new RegExp(Object.keys(aliases).join('|'), 'g');
const foldAliases = (s: string) => s.replace(aliasPattern, name => aliases[name]);
export const normSearch = (s: string) => foldAliases(normalize(s));

// 空格和连字符折叠后容易把 METR 当成 AlphaGeometry 的一部分。给常见缩写保留原始词界。
const acronym = /^(?:metr|ipo|api|arc|mcp|imo|agi|wau)$/;
export function indexText(s: string) {
  const raw = normalize(s);
  const key = foldAliases(raw);
  const tokens = s.toLowerCase().match(/[a-z]+/g)?.filter(word => acronym.test(word)) ?? [];
  return (raw === key ? raw : raw + '|' + key) + [...new Set(tokens)].map(word => '|@' + word + '|').join('');
}
export const contains = (index: string, term: string) => index.includes(acronym.test(term) ? '|@' + term + '|' : term);

// 年份约束发生日，不能因摘要里提到了下一年就跨年命中。组合查询也可带年月或日期。
function dateFilter(input: string) {
  const spaced = input.replace(/([年月日])(?=[a-z])/gi, '$1 ');
  const token = spaced.match(/(^|\s|\p{Script=Han})((?:19|20|21)\d{2}(?:\s*年(?:\s*\d{1,2}\s*月(?:\s*\d{1,2}\s*日?)?)?|\s*[./-]\s*\d{1,2}(?:\s*[./-]\s*\d{1,2})?|\d{4})?)(?=$|\s|\p{Script=Han})/u);
  if (!token) return { date: '', invalidDate: false, term: input };
  const term = spaced.replace(token[0], token[1] + ' ').trim();
  const compact = token[2].replace(/\s+/g, '');
  const [year, month, day] = /^\d{8}$/.test(compact)
    ? [compact.slice(0, 4), compact.slice(4, 6), compact.slice(6)]
    : compact.split(/[年月日./-]/);
  if (!month) return { date: year, invalidDate: false, term };
  const ym = year + '-' + month.padStart(2, '0');
  const date = day ? ym + '-' + day.padStart(2, '0') : ym;
  const last = new Date(Date.UTC(Number(year), Number(month), 0)).getUTCDate();
  const invalidDate = Number(month) < 1 || Number(month) > 12 || !!day && (Number(day) < 1 || Number(day) > last);
  return { date, invalidDate, term };
}

// 双语索引的首字段是中文标题。只匹配发布动作前后的完整对象，
// 例如「GPT-4 发布」和「OpenAI 发布 GPT-5.5」，不把「ChatGPT 上线新功能」算成 ChatGPT 发布。
export function releaseSubject(index: string, phrase: string) {
  const title = foldAliases(index.split('|', 1)[0]);
  const pos = title.indexOf(phrase);
  if (pos < 0) return false;
  const before = title.slice(0, pos);
  const after = title.slice(pos + phrase.length);
  if ((!before || /[与和、,]$/.test(before)) &&
    /^(?:正式|研究|预览版|订阅)?(?:发布|开源|上线|推出|开放(?:(?:模型)?权重|研究预览)?|公布|预览版?|正式版)(?:[,:]|$)/.test(after)) return true;
  if (/(?:发布|开源|上线|推出|开放|公布|宣布)(?:推理模型|小模型|模型)?$/.test(before) &&
      /^(?:权重|预览|app)?(?:[,:]|$)/.test(after)) return true;
  // 同场发布的多个完整型号可分别查询，避免把型号前缀或正文里的产品算进来。
  const models = title.match(/发布([a-z0-9]+(?:[和与、][a-z0-9]+)+)(?:[,:]|$)/)?.[1];
  return models?.split(/[和与、]/).includes(phrase) ?? false;
}

// 「诺贝尔奖」要能找到「诺贝尔物理学奖」。把词拆成前后两段，两段须按原顺序出现在同一字段内，中间最多隔八个字。
// 首段至少两个字，只在整词没有任何结果时使用。
const canLoosen = (word: string) => /\p{Script=Han}/u.test(word) && word.length >= 3;
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const loosePattern = (word: string) => new RegExp(Array.from({ length: word.length - 2 }, (_, i) =>
  escapeRe(word.slice(0, i + 2)) + '[^|]{0,8}?' + escapeRe(word.slice(i + 2))).join('|'));

export function parseSearchQuery(raw: string, loose = false) {
  const input = raw.normalize('NFKC').trim();
  const key = normSearch(input);
  const idMatch = key.match(/^(?:#e?|e)(\d+)$/);
  const id = idMatch ? Number(idMatch[1]) : null;
  const { date, invalidDate, term } = dateFilter(input);
  const suggestedId = !date && /^\d+$/.test(input) ? Number(input) : null;
  const release = term.replace(/(?:的?(?:发布时间|发布日期|何时发布|什么时候发布|是哪天发布的)|\brelease date|\blaunch date)[?？]?$/i, '')
    .replace(/^when (?:did|was) (.+?) (?:launch|released|launched)\??$/i, '$1').trim();
  const text = release || term;
  const phrase = normSearch(text);
  const words = (text.match(/[a-z0-9]+(?:[-.][a-z0-9]+)*|[\p{Script=Han}]+/giu) ?? [])
    .map(normSearch).filter(word => !/^(the|of|in|on|when|was|did|is|a|an)$/.test(word));
  const multiple = words.length > 1 && words.every(word => word.length >= 2);
  const patterns = new Map(loose ? words.filter(canLoosen).map(word => [word, loosePattern(word)]) : []);
  const has = (index: string, word: string) => contains(index, word) || !!patterns.get(word)?.test(index);
  function matchesText(index: string) {
    return contains(index, phrase) || ((multiple || (loose && words.length === 1)) && words.every(word => has(index, word)));
  }
  return {
    key, phrase, text, date, suggestedId, invalidDate, matchesText, releaseQuery: text !== term,
    loose, canLoosen: !loose && id === null && !invalidDate && text === term && words.some(canLoosen),
    needsIndex: !!phrase && id === null && !invalidDate,
    suggestedMonth: date.length === 10 ? date.slice(0, 7) : '',
    matches(eventId: number, eventDate: string, index: string) {
      if (id !== null) return eventId === id;
      if (invalidDate || (date && !eventDate.startsWith(date))) return false;
      if (text !== term) return releaseSubject(index, phrase);
      return !phrase || eventId === suggestedId || matchesText(index);
    },
  };
}
export type SearchQuery = ReturnType<typeof parseSearchQuery>;
