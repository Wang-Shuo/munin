// 结构化数据（Schema.org JSON-LD @graph）与 SEO 元信息工具。
// 所有页面共用统一的 Organization / WebSite @id，确保实体图谱连贯无重复。
import { SITE } from '../config';
import { HTML_LANG, type Lang } from '../i18n';

export function orgId(site: URL): string {
  return new URL('/#organization', site).href;
}

export function websiteId(site: URL): string {
  return new URL('/#website', site).href;
}

export function organizationNode(site: URL): Record<string, unknown> {
  return {
    '@type': 'Organization',
    '@id': orgId(site),
    name: `${SITE.name} (${SITE.nameEn})`,
    alternateName: [SITE.name, SITE.nameEn],
    url: site.href,
    logo: new URL('/icon.png', site).href,
    ...(SITE.repo ? { sameAs: [SITE.repo] } : {}),
  };
}

export function websiteNode(site: URL, lang: Lang): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': websiteId(site),
    url: site.href,
    name: `${SITE.name} ${SITE.nameEn}`,
    alternateName: [SITE.name, SITE.nameEn],
    description: lang === 'en' ? SITE.descriptionEn : SITE.description,
    inLanguage: Object.values(HTML_LANG),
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
