// @ts-check
import { createHash } from 'node:crypto';

/**
 * 用英文导出表中不随翻译、读数修订或排序而变化的字段定位样本。
 * @param {{ fields: string[], legacy: string[] }} registry
 * @param {string[]} head
 * @param {(string | number)[][]} rows
 */
export function stablePointIds({ fields, legacy }, head, rows) {
  const columns = fields.map(field => head.indexOf(field));
  if (columns.includes(-1)) throw new Error('Missing point identity field: ' + fields.join(', '));
  const known = new Map(legacy.map((key, i) => [key, String(i + 1)]));
  if (known.size !== legacy.length) throw new Error('Duplicate legacy point');
  const ids = rows.map(values => {
    const key = columns.map(i => values[i]).join('|');
    return known.get(key) ?? 's-' + createHash('sha256').update(key).digest('hex').slice(0, 16);
  });
  if (new Set(ids).size !== ids.length) throw new Error('Duplicate observation: ' + fields.join(', '));
  return ids;
}
