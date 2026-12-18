// 日期版只冻结数据与读数，不固定字号和布局。视觉调整不应迫使旧数据重发。
import { createHash } from 'node:crypto';
import { parse } from 'parse5';

export const sha256 = data => createHash('sha256').update(data).digest('hex');

export function chartSignal(html) {
  const nodes = [];
  const visit = node => {
    if (node.tagName) nodes.push(Object.fromEntries(node.attrs.map(a => [a.name, a.value])));
    node.childNodes?.forEach(visit);
  };
  visit(parse(html));
  const values = key => nodes.flatMap(n => n[key] === undefined ? [] : [n[key]]);
  const readings = values('data-points').map(series =>
    JSON.parse(series).map(({ x, y, ys, ...point }) => point));
  const signal = [readings, values('data-group-btn'), values('data-topic-shares'), values('data-efforts')];
  const cite = nodes.find(n => n['data-copy-kind'] === 'citation');
  return {
    hash: sha256(JSON.stringify(signal)),
    ids: values('data-point-id'),
    rows: values('data-table-row').length,
    citation: cite?.['data-copy'].replace(cite['data-copy-url'], '').trim(),
  };
}
