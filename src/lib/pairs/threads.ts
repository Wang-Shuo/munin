import { getData } from '../data';
import type { Pair } from './types';

// 公告日期和链接沿用档案。只接受能定位到某一天、某一份原文的记录。
function publication(id: number, match: string) {
  const event = getData('zh').eventById.get(id);
  const urls = event?.sources.filter(url => url.includes(match));
  if (!event || event.approx || urls?.length !== 1) throw new Error(`Check publication #${id} (${match})`);
  return { id, day: event.day, date: event.date, url: urls[0] };
}

const rules = publication(160, 'cac.gov.cn/');
const qwen25 = publication(87, '/qwen2.5/');
const qwen3 = publication(128, '/qwen3/');
export const shoppingReleases = [
  { ...publication(106, '/introducing-operator/'), name: 'Operator' },
  { ...publication(109, '/introducing-deep-research/'), name: 'deep research' },
  { ...publication(148, '/introducing-chatgpt-agent/'), name: 'ChatGPT agent' },
];
const days = shoppingReleases[2].day - shoppingReleases[1].day;

// 固定到核过的版本。Qwen3 的首发公告写明了许可，仓库在 7 月才加入 LICENSE 文件。
type Grant = 'apache' | 'research' | 'custom';
// 对应下列固定版本的授权、非商业定义、额外商用条款，各型号的原文和引用共用同一锚点。
const grantLine: Record<Grant, number> = { apache: 67, research: 16, custom: 27 };
function family(name: string, launch: typeof qwen25, refs: [size: string, revision: string, grant?: Grant][]) {
  const models = refs.map(([size, revision, grant = 'apache']) => {
    const model = `${name}-${size}`;
    const url = `https://huggingface.co/Qwen/${model}/blob/${revision}/LICENSE#L${grantLine[grant]}`;
    return { size, grant, source: { url, label: { zh: `${model} 许可`, en: `${model} license` } } };
  });
  return { name, launch, models, apache: models.filter(m => m.grant === 'apache').length };
}

export const qwenFamilies = [
  family('Qwen2.5', qwen25, [
    ['0.5B', '2630d3d2321bc1f1878f702166d1b2af019a7310'],
    ['1.5B', 'e5dfabbcffd9b0c7b31d89b82c5a6b72e663f32c'],
    ['3B', 'e4aa5ac50aa507415cda96cc99eb77ad0a3d2d34', 'research'],
    ['7B', '09a0bac5707b43ec44508eab308b0846320c1ed4'],
    ['14B', 'd02b64ba1ce86bf9948668a13f82709600431ccc'],
    ['32B', 'ff23665d01c3665be5fdb271d18a62090b65c06d'],
    ['72B', '587cc4061cf6a7cc0d429d05c109447e5cf063af', 'custom'],
  ]),
  family('Qwen3', qwen3, [
    ['0.6B', 'c1899de289a04d12100db370d81485cdf75e47ca'],
    ['1.7B', '70d244cc86ccca08cf5af4e1e306ecf908b1ad5e'],
    ['4B', '1cfa9a7208912126459214e8b04321603b3df60c'],
    ['8B', 'b968826d9c46dd6066d109eabc6255188de91218'],
    ['14B', '40c069824f4251a91eefaf281ebe4c544efd3e18'],
    ['32B', '9216db5781bf21249d130ec9da846c4624c16137'],
    ['30B-A3B', 'ad44e777bcd18fa416d9da3bd8f70d33ebb85d39'],
    ['235B-A22B', '8efa61729e24bd65b1d152b5ab5409052aa80e65'],
  ]),
];
const [older, newer] = qwenFamilies;

export const threadPairs = [
  {
    key: 'image-signals', page: '/threads/rules/', ids: [rules.id],
    title: { zh: '截图里没有 AI 标识，就能当实拍吗？', en: 'Does a screenshot without an AI label prove it’s a real photo?' },
    summary: {
      zh: '不能。截图可能丢掉原文件的来源记录，藏在像素里的水印也可能检测不到。想核实一张图，先找最早发布的原文件和拍摄者。',
      en: 'No. A screenshot can lose the original file’s credentials, and a watermark in the pixels may go undetected. Look for the earliest available file and check who took the picture.',
    },
    sources: [
      { url: 'https://deepmind.google/blog/identifying-ai-generated-images-with-synthid/',
        label: { zh: 'Google DeepMind · 像素里的 SynthID 水印', en: 'Google DeepMind · SynthID in the pixels' } },
      { url: 'https://openai.com/index/understanding-the-source-of-what-we-see-and-hear-online/',
        label: { zh: 'OpenAI · DALL·E 3 的 C2PA 来源记录', en: 'OpenAI · C2PA credentials for DALL·E 3' } },
      { url: 'https://help.openai.com/en/articles/8912793-provenance-signals-in-content-processed-by-openai-tools',
        label: { zh: 'OpenAI · 截图和编辑的影响', en: 'OpenAI · How screenshots and edits affect provenance' } },
      { url: rules.url, label: { zh: '《人工智能生成合成内容标识办法》第五、六条', en: 'China’s AI content labeling rules, Articles 5–6 (Chinese)' } },
    ],
  },
  {
    key: 'qwen-licenses', page: '/threads/open/', ids: [qwen25.id, qwen3.id],
    title: { zh: '收费应用把 Qwen2.5 从 7B 换成 3B，还能照用吗？', en: 'Can a paid app switch from Qwen2.5 7B to 3B on the same terms?' },
    summary: {
      zh: `Qwen2.5 首发的 ${older.models.length} 款通用模型中，${older.apache} 款采用 Apache 2.0。3B 是例外，商用要另获许可。到了 Qwen3，首发的 ${newer.models.length} 款通用模型都采用了 Apache 2.0。这里比的是模型权重，训练数据和 API 要另查条款。`,
      en: `Apache 2.0 covered ${older.apache} of ${older.models.length} general-purpose Qwen2.5 models at launch. The 3B weights require separate permission for commercial use. All ${newer.models.length} general-purpose Qwen3 models at launch used Apache 2.0. Check training data and API terms separately.`,
    },
    sources: qwenFamilies.map(({ launch, name }) => ({
      url: launch.url, label: { zh: `${name} 首发公告`, en: `${name} launch announcement` },
    })),
    inlineSources: qwenFamilies.flatMap(group => group.models.map(m => m.source)),
  },
  {
    key: 'shopping-agent', page: '/threads/agents/', ids: shoppingReleases.map(r => r.id),
    title: { zh: '请 AI 帮忙买洗衣机，哪一步还得自己来？', en: 'If AI shops for a washing machine, when do you take over?' },
    summary: {
      zh: `2025 年 2 月 2 日，OpenAI 提出把调研和网页操作合在一起。相隔 ${days} 天，7 月 17 日的公告说，ChatGPT agent 已能在同一次对话里做这两件事。按当时的设计，购买前仍要征得你的同意。`,
      en: `On February 2, 2025, OpenAI outlined a plan to combine deep research and Operator. Its July 17 announcement, ${days} days later, described how ChatGPT agent could research and act in the same conversation. It was designed to ask for permission before a purchase.`,
    },
    sources: shoppingReleases.map(({ name, date, url }) => ({
      url, label: { zh: `${date} · ${name} 发布说明`, en: `${date} · Introducing ${name}` },
    })),
  },
] satisfies Pair[];
