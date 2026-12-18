import type { APIRoute } from 'astro';
import { getData } from '../../lib/data';
import { DATASETS, getDatasetView, type ChartAnchor } from '../../lib/datasets';
import { indexText } from '../../lib/search-query';
import { pointId } from '../../lib/point-ids';

// 从双语导出表提取样本名称和定位参数，快搜无需下载整张来源表。
const aliases: Record<ChartAnchor, string[]> = {
  usage: ['消息用途', '写作请求', '实用建议', '信息查询', '技术帮助', '自我表达', '多媒体', 'OpenAI Signals', 'advice', 'writing', 'information seeking', 'ChatGPT 使用场景', 'ChatGPT topics', 'message shares'],
  users: ['周活人数', '周活跃用户数', 'weekly users', 'WAU'],
  china: ['中国互联网络信息中心', '中国生成式 AI 普及率', '中国 AI 用户数', '中国普及率', '总人口', '中国 AI 普及率', '中国 AI 用户', 'China AI adoption'],
  computer: ['OSWorld 2.1', '部分得分', '推理强度', '完整完成率', '每题输出 token', 'partial credit', 'reasoning effort', '电脑任务', 'computer task completion'],
  horizon: ['50% 成功率', '80% 成功率', '50% success', '80% success', '自主工作时间', '专家耗时', '成功率', 'P80', 'P50', '任务时长', 'task duration'],
  context: ['上下文长度', '模型上下文长度', '模型上下文窗口', 'token 上限', '上下文限制', 'context length', 'context limit'],
  arc: ['80%', '85%', '90%', '图形推理', 'ARC 成本', 'ARC-AGI-2 达标成本', '过线成本', 'ARC Prize', '推理费用', '每题成本', 'ARC-AGI cost'],
  price: ['标价', '输入价格', '输入价', '输出价', 'API 价格', '单价', 'pricing', 'input price', 'output price', 'API cost', '输出价格', 'API 单价', 'token pricing', 'API prices'],
  capital: ['公司市值', '融资估值', 'market cap', 'company valuations'],
  compute: ['英伟达财报', '数据中心占比', '数据中心同比', 'datacenter revenue', '英伟达营收', '数据中心收入', 'Nvidia earnings'],
};

export const GET: APIRoute = () => Response.json(DATASETS.map(({ slug, anchor, metricKey }) => {
  const zh = getDatasetView(slug, 'zh');
  const en = getDatasetView(slug, 'en');
  const title = { zh: getData('zh').metrics[metricKey].title, en: getData('en').metrics[metricKey].title };
  const terms = [slug, title.zh, title.en, zh.heading, en.heading, zh.shortLabel, en.shortLabel,
    zh.variableMeasured, en.variableMeasured, ...zh.keywords, ...en.keywords, ...aliases[anchor]];
  const index = [...new Set(terms.map(indexText))].join('|');
  const samples = en.csvRows.map((row, i) => {
    const field = (name: string, values = row) => String(values[en.csvHead.indexOf(name)] ?? '');
    const date = field('date') || field('month') || field('quarter_end_date') || field('release_month') || field('updated');
    const name = field('model') || field('company') || field('fiscal_quarter');
    const group = field('threshold_pct') || field('effort').toLowerCase();
    const terms = [name, field('company', zh.csvRows[i]), field('vendor'), field('effort'), field('basis')];
    // 智谱以港元计价，仅在来源表列出，不生成不存在的美元图点。
    const id = anchor === 'usage' || field('currency') === 'HKD' ? undefined : pointId(slug, i);
    return { id, date, name, index: terms.filter(Boolean).map(indexText).join('|'), group: group || undefined };
  });
  return { slug, anchor, title, index, samples };
}));
