import type { APIRoute } from 'astro';
import { getData } from '../../lib/data';
import { DATASETS, getDatasetView, type ChartAnchor } from '../../lib/datasets';
import { indexText } from '../../lib/search-query';

// 只在构建时读取指标。两种语言共用标题与搜索词，浏览器无需下载数据点和来源表。
const aliases: Record<ChartAnchor, string[]> = {
  usage: ['消息用途', 'ChatGPT 使用场景', 'ChatGPT topics', 'message shares'],
  users: ['周活人数', '周活跃用户数', 'weekly users', 'WAU'],
  china: ['中国互联网络信息中心', '中国 AI 普及率', '中国 AI 用户', 'China AI adoption'],
  computer: ['OSWorld 2.1', '电脑任务', '完整完成率', 'computer task completion'],
  horizon: ['自主工作时间', '任务时长', 'task duration'],
  context: ['上下文长度', '上下文限制', 'context length', 'context limit'],
  arc: ['图形推理', '推理费用', '每题成本', 'ARC-AGI cost'],
  price: ['输入价格', '输出价格', 'API 单价', 'token pricing', 'API prices'],
  capital: ['公司市值', '融资估值', 'market cap', 'company valuations'],
  compute: ['英伟达财报', '英伟达营收', '数据中心收入', 'Nvidia earnings'],
};

export const GET: APIRoute = () => Response.json(DATASETS.map(({ slug, anchor, metricKey }) => {
  const zh = getDatasetView(slug, 'zh');
  const en = getDatasetView(slug, 'en');
  const title = { zh: getData('zh').metrics[metricKey].title, en: getData('en').metrics[metricKey].title };
  const terms = [slug, title.zh, title.en, zh.heading, en.heading, zh.shortLabel, en.shortLabel,
    ...zh.keywords, ...en.keywords, ...aliases[anchor]];
  const index = [...new Set(terms.map(indexText))].join('|');
  return { slug, title, index };
}));
