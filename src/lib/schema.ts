// 结构化数据（Schema.org JSON-LD @graph）与 SEO 元信息工具。
// 所有页面共用统一的 Organization / WebSite @id，确保实体图谱连贯无重复。
import { SITE } from '../config';
import { HTML_LANG, type Lang, localePath } from '../i18n';

export const toIsoDate = (d: string): string => (d.length === 7 ? `${d}-01` : d);

/** 按词边界（英文）或自然边界（中文）截断描述，避免在英文单词中间截断 */
export function truncateDesc(text: string, maxLen: number, lang: Lang): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen - 1);
  if (lang === 'en') {
    const cut = slice.lastIndexOf(' ');
    const base = (cut > maxLen * 0.6 ? slice.slice(0, cut) : slice).replace(/[,;:\-–—]+$/, '');
    return `${base}…`;
  }
  return `${slice.replace(/[，、；：—]+$/, '')}…`;
}

export function orgId(site: URL): string {
  return new URL('/#organization', site).href;
}

export function websiteId(site: URL, lang: Lang): string {
  return new URL(localePath(lang, '/#website'), site).href;
}

export function organizationNode(site: URL): Record<string, unknown> {
  return {
    '@type': 'Organization',
    '@id': orgId(site),
    name: `${SITE.name} (${SITE.nameEn})`,
    alternateName: [SITE.name, SITE.nameEn],
    url: site.href,
    logo: {
      '@type': 'ImageObject',
      url: new URL('/og-en.png', site).href,
      width: 1200,
      height: 630,
    },
    ...(SITE.repo ? { sameAs: [SITE.repo] } : {}),
  };
}

export function websiteNode(site: URL, lang: Lang): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': websiteId(site, lang),
    url: new URL(localePath(lang, '/'), site).href,
    name: lang === 'en' ? SITE.nameEn : SITE.name,
    alternateName: lang === 'en' ? SITE.name : SITE.nameEn,
    description: lang === 'en' ? SITE.descriptionEn : SITE.description,
    inLanguage: HTML_LANG[lang],
    publisher: { '@id': orgId(site) },
  };
}

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function breadcrumbNode(items: BreadcrumbItem[]): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildGraph(site: URL, lang: Lang, nodes: Record<string, unknown>[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': [organizationNode(site), websiteNode(site, lang), ...nodes],
  };
}
