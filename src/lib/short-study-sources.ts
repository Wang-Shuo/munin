import type { Lang } from '../i18n';
import { getData } from './data';
import { qwenFamilies } from './pairs/threads';
import { mistralPreviewId, museGlimmerId, type ShortStudySlug } from './research';
import { revisits } from './revisits';

export const studyArticles = {
  cache: 'https://openai.com/index/api-prompt-caching/',
  trial: 'https://www.nature.com/articles/s41591-025-04074-y',
  analysis: 'https://github.com/am-bean/HELPMed/blob/35b50de8fa5debd1f1ebc2c768496dd3b6ad4cf4/notebooks/streamlined_results.ipynb',
  osi: 'https://opensource.org/ai/open-source-ai-definition',
  r1: 'https://huggingface.co/deepseek-ai/DeepSeek-R1#7-license',
} as const;

export function getShortStudyData(lang: Lang) {
  const zh = lang === 'zh';
  const { eventById } = getData(lang);
  const license = eventById.get(28)!.sources.find(s => s.endsWith('/LICENSE'))!;
  const preview = eventById.get(mistralPreviewId)!;
  const mistral = ['Flash', 'Nano'].map(name => {
    const files = preview.sources.filter(s => s.includes('/mistralai/NemoChonk-' + name + '-'));
    const card = files.find(s => s.endsWith('/README.md'));
    const terms = files.find(s => s.endsWith('/LICENSE.md'));
    if (!card || !terms || !/\/blob\/[a-f0-9]{40}\/README\.md$/.test(card) || card.replace('/README.md', '/LICENSE.md') !== terms)
      throw new Error('Missing matching Mistral 5 ' + name + ' model card and license at a fixed revision');
    return { name, card, terms };
  });
  const glimmer = eventById.get(museGlimmerId)!;
  const card = glimmer.sources.find(s =>
    /^https:\/\/huggingface\.co\/meta-models\/Muse-Glimmer-1\.5-30B\/blob\/[a-f0-9]{40}\/README\.md$/.test(s));
  if (!card) throw new Error('Missing Muse Glimmer 1.5 model card at a fixed revision');
  const muse = {
    id: glimmer.id, card,
    terms: card.replace(/README\.md$/, 'LICENSE'),
    policy: card.replace(/README\.md$/, 'USAGE_POLICY.md'),
  };
  if (![muse.terms, muse.policy].every(url => glimmer.sources.includes(url)))
    throw new Error('Muse Glimmer 1.5 model card, license and usage policy must share a revision');
  const qwen = qwenFamilies[0].models.find(m => m.size === '3B')!;
  const ipo = revisits.find(r => r.slug === 'ipo')!.later;
  if (!license || qwen.grant !== 'research' || !ipo[2].url.endsWith('ipo-close')) {
    throw new Error('Review license and closing sources');
  }
  const grants = [
    {
      name: 'DeepSeek-R1',
      note: zh
        ? '原版 R1 的代码与权重采用 MIT 许可，可商用。分发时保留授权和版权声明。若改用蒸馏版，还要逐个查基座模型。'
        : 'The original R1 code and weights use MIT terms allowing commercial use. Keep the copyright and permission notices when distributing. Check the base model separately for each distilled variant.',
      url: studyArticles.r1,
    },
    {
      name: 'Qwen2.5-3B',
      note: zh
        ? '通用 3B 的许可仅限研究或评估。商用须另向许可方申请并取得授权。即便同系列的 7B 用 Apache 2.0，也不能套给这份权重。'
        : 'The general 3B license covers research and evaluation only. Obtain separate authorization for commercial use. The Apache 2.0 terms for the 7B model do not carry over.',
      url: qwen.source.url,
    },
    {
      name: 'Llama 2',
      note: zh
        ? '社区许可允许有条件的商用。若在发布日，使用方或关联方的产品或服务上一个月的月活超过 7 亿，须另获 Meta 明确许可。还需遵守可接受使用政策。'
        : 'Commercial use is conditional. If the licensee’s or affiliates’ products or services exceeded 700 million monthly active users in the month before release, separate express permission from Meta is required. The acceptable use policy also applies.',
      url: license,
    },
  ];
  // 论文图 2 的公开分析，每组 600 条情境作答。模型独答另取三种模型的合并均值。
  const groups = [
    [zh ? '模型独答均值' : 'Models alone, mean', '94.9%', '56.3%'],
    [zh ? '用 GPT-4o' : 'With GPT-4o', '34.5%', '43.7%'],
    [zh ? '用 Llama 3 70B' : 'With Llama 3 70B', '34.0%', '44.2%'],
    [zh ? '用 Command R+' : 'With Command R+', '32.0%', '41.7%'],
    [zh ? '自选信息来源' : 'Control, own sources', '47.0%', '42.3%'],
  ];
  const flows = [
    [zh ? '定价时' : 'At pricing', 956351354, 0],
    [zh ? '交割时' : 'At closing', 1103351354, 0],
    [zh ? '交割及同期私募' : 'Including the private placement', 1103351354, 313253007],
  ] as const;

  const sourcesBySlug: Record<ShortStudySlug, string[]> = {
    costs: [studyArticles.cache],
    reliability: [studyArticles.trial, studyArticles.analysis],
    open: [studyArticles.osi, studyArticles.r1, license, qwen.source.url, ...mistral.flatMap(m => [m.terms, m.card]), muse.terms, muse.card, muse.policy],
    money: [ipo[1].url, ipo[2].url],
  };

  return { license, preview, mistral, muse, qwen, ipo, grants, groups, flows, sourcesBySlug };
}
