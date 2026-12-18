// Point identifiers are shared by both locales. Never rebuild the legacy list
// from a later edition. A removed observation's URL must stay unassigned.
import { stablePointIds } from './point-keys.mjs';
import registry from '../data/point-registry.json';
import { getDatasetView, type DatasetSlug } from './datasets';

const cache = new Map<DatasetSlug, string[]>();

export function pointId(slug: DatasetSlug, row: number): string {
  if (slug === 'chatgpt-usage') throw new Error('Usage links use month, not point');
  let ids = cache.get(slug);
  if (!ids) {
    const { csvHead, csvRows } = getDatasetView(slug, 'en');
    ids = stablePointIds(registry[slug], csvHead, csvRows);
    cache.set(slug, ids);
  }
  if (!ids[row]) throw new Error(`Missing observation in ${slug} at row ${row}`);
  return ids[row];
}
