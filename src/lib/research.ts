import YAML from 'yaml';
import studiesYaml from '../data/studies.yaml?raw';
import { LANGS, type Text } from '../i18n';

export type ShortStudySlug = 'costs' | 'reliability' | 'open' | 'money';

export interface StudyMeta {
  slug: string;
  path: string;
  label: Text;
  dateLabel: Text;
  stat: Text;
  title: Text;
  excerpt: Text;
  keywords: string;
  threadSlug: string;
  eventIds: number[];
}

interface StudiesFile {
  mistralPreviewId: number;
  museGlimmerId: number;
  developer: StudyMeta;
  shortStudies: (StudyMeta & { slug: ShortStudySlug })[];
}

const parsed: StudiesFile = YAML.parse(studiesYaml);

export const mistralPreviewId = parsed.mistralPreviewId;
export const museGlimmerId = parsed.museGlimmerId;
export const developer = parsed.developer;
export const shortStudies = parsed.shortStudies;
export const allStudies: StudyMeta[] = [developer, ...shortStudies];

const seen = new Set<string>();
for (const item of allStudies) {
  if (
    !item.slug || seen.has(item.slug) || !/^\/research\/[a-z0-9-]+\/$/.test(item.path) ||
    LANGS.some(lang => !item.title?.[lang]?.trim() || !item.excerpt?.[lang]?.trim() || !item.label?.[lang]?.trim())
  ) {
    throw new Error(`studies.yaml: check study ${item.slug}`);
  }
  seen.add(item.slug);
}

export const shortStudyBySlug = (slug: string) => shortStudies.find(s => s.slug === slug);

export const studyGuides = [
  developer,
  ...shortStudies,
  {
    slug: 'revisited',
    path: '/revisited/',
    title: { zh: '后来呢？', en: 'What happened next?' },
    keywords: '年度回看 预测 复盘 revisited follow-up',
  },
];

// 在查证原始事件时也能读到研究方法和适用边界。
export function studyForEvent(id: number) {
  if (developer.eventIds.includes(id)) return developer;
  if (id === museGlimmerId) {
    const study = shortStudyBySlug('open')!;
    return { ...study, path: study.path + '#muse-glimmer' };
  }
  const slug = id === 325 ? 'reliability' : id === 309 ? 'money' : [28, mistralPreviewId].includes(id) ? 'open' : '';
  return slug ? shortStudyBySlug(slug) : undefined;
}
