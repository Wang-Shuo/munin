// 校验实际交付的 HTML、XML 和图片。无网络、浏览器或第三方凭据依赖。
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parse } from 'parse5';
import sax from 'sax';
import sharp from 'sharp';
import YAML from 'yaml';

const origin = 'https://' + readFileSync('dist/CNAME', 'utf8').trim();
const read = path => readFileSync('dist' + path, 'utf8');
const sitemap = new Map();
const xml = sax.parser(true, { trim: true });
let entry;
xml.onopentag = ({ name, attributes }) => {
  if (name === 'url') entry = { alternates: {} };
  if (name === 'xhtml:link') {
    const { hreflang, href, rel } = attributes;
    assert.equal(rel, 'alternate');
    assert(!entry.alternates[hreflang], '站点地图语言重复 ' + href);
    entry.alternates[hreflang] = href;
  }
};
xml.ontext = text => {
  if (entry && ['loc', 'lastmod'].includes(xml.tag.name)) entry[xml.tag.name] = text;
};
xml.onclosetag = name => {
  if (name !== 'url') return;
  const path = new URL(entry.loc).pathname;
  assert.equal(entry.loc, origin + path, '站点地图网址应为规范地址');
  assert(!sitemap.has(path), '重复网址 ' + path);
  sitemap.set(path, entry);
  entry = undefined;
};
xml.write(read('/sitemap.xml')).close();
assert(sitemap.size, '站点地图为空');

const robots = read('/robots.txt');
const icon = await sharp('dist/icon.png').metadata();
assert(icon.width === 192 && icon.height === 192, '站点图标尺寸有误');
assert(robots.includes('Sitemap: ' + origin + '/sitemap.xml'));
const denied = robots.split('\n').filter(s => s.startsWith('Disallow: ')).map(line =>
  new RegExp('^' + line.slice(10).replaceAll('?', '\\?').replaceAll('*', '.*')));
const blocked = path => denied.some(re => re.test(path));
for (const prefix of ['', '/en']) {
  for (const suffix of ['/explore/?event=102', '/chronicle/?q=AI', '/chronicle/?utm_source=x&thread=price']) {
    assert(blocked(prefix + suffix), '应限制交互状态 ' + prefix + suffix);
  }
  for (const suffix of ['/?utm_source=x', '/chronicle/?utm_medium=x', '/data/llm-api-pricing/?price=output']) {
    assert(!blocked(prefix + suffix), '应允许抓取规范网址信息 ' + prefix + suffix);
  }
}

function* elements(node) {
  if (node.tagName) yield node;
  for (const child of node.childNodes ?? []) yield* elements(child);
}
const attr = (el, name) => el?.attrs.find(a => a.name === name)?.value;
const text = node => node?.value ?? (node?.childNodes ?? []).map(text).join('');
const sameLanguage = (a, b) => a.startsWith('/en/') === b.startsWith('/en/');
const titles = new Map(), descriptions = new Map(), cards = new Map(), outgoing = new Map();
const ids = new Map(), anchors = [];
const records = new Map(), moments = [];
const milestoneIds = new Set(YAML.parse(readFileSync('src/data/events.yaml', 'utf8')).filter(e => e.core).map(e => e.id));
let articles = 0, questions = 0, storyLinks = 0;

for (const file of readdirSync('dist', { recursive: true }).filter(f => f.endsWith('.html'))) {
  const path = '/' + file.replace(/index\.html$/, '');
  const nodes = [...elements(parse(read('/' + file)))];
  const byTag = tag => nodes.filter(e => e.tagName === tag);
  const metas = byTag('meta');
  const meta = key => attr(metas.find(m => (attr(m, 'name') || attr(m, 'property')) === key), 'content');
  const mapped = sitemap.get(path);
  if (meta('robots')?.includes('noindex')) {
    assert(!mapped, path + ' 已标 noindex，不应进入站点地图');
    continue;
  }
  assert(mapped && !blocked(path), path + ' 未在站点地图中或被 robots.txt 屏蔽');
  const { loc, lastmod, alternates } = mapped;
  const en = path.startsWith('/en/');
  const zhPath = en ? path.slice(3) : path;
  const expected = { 'zh-CN': origin + zhPath, en: origin + '/en' + zhPath, 'x-default': origin + '/en' + zhPath };
  const links = byTag('link');
  const alts = links.filter(n => attr(n, 'rel') === 'alternate' && attr(n, 'hreflang'));
  assert.equal(attr(byTag('html')[0], 'lang'), en ? 'en' : 'zh-CN', path);
  assert.deepEqual(links.filter(n => attr(n, 'rel') === 'canonical').map(n => attr(n, 'href')), [loc], path);
  assert.equal(alts.length, 3, path);
  assert.deepEqual(Object.fromEntries(alts.map(n => [attr(n, 'hreflang'), attr(n, 'href')])), expected, path);
  assert.deepEqual(alternates, expected, path + ' 站点地图语言版本有误');
  assert(sitemap.has(en ? zhPath : '/en' + path), path + ' 缺少另一语种');
  assert.equal(byTag('h1').length, 1, path + ' 主标题数量有误');
  assert.equal(byTag('title').filter(n => n.parentNode.tagName === 'head').length, 1, path);
  const title = text(byTag('title').find(n => n.parentNode.tagName === 'head')).trim();
  const description = meta('description')?.trim();
  for (const [value, used] of [[title, titles], [description, descriptions]]) {
    assert(value && !/(?:…|\.{3})$/.test(value), path + ' 标题或摘要缺失、截断');
    assert(!used.has(value), path + ' 与 ' + used.get(value) + ' 重复文案 ' + value);
    used.set(value, path);
  }
  assert.equal(meta('og:url'), loc, path);
  for (const kind of ['og', 'twitter']) {
    assert.equal(meta(kind + ':title'), title, path);
    assert.equal(meta(kind + ':description'), description, path);
  }
  const card = meta('og:image');
  assert.equal(card, meta('twitter:image'), path);
  assert(card?.startsWith(origin + '/') && meta('og:image:alt') && !blocked(new URL(card).pathname), path + ' 分享图片不可用');
  const buffer = readFileSync('dist' + new URL(card).pathname);
  const { width, height } = await sharp(buffer).metadata();
  assert(width === 1200 && height === 630, path + ' 分享图片尺寸有误');
  const hash = createHash('sha256').update(buffer).digest('hex');
  assert(!cards.has(hash), path + ' 与 ' + cards.get(hash) + ' 共用分享图片');
  cards.set(hash, path);
  for (const img of byTag('img')) {
    assert(attr(img, 'alt') !== undefined, path + ' 图片缺少 alt');
    if (!attr(img, 'src')?.startsWith('/images/stories/')) continue;
    assert(attr(img, 'sizes') && attr(img, 'srcset'), path + ' 故事图片没有响应式尺寸');
    for (const candidate of attr(img, 'srcset').split(',')) {
      const [url, w] = candidate.trim().split(/\s+/);
      const actual = await sharp('dist' + url).metadata();
      assert.equal(actual.width + 'w', w, path + ' ' + url);
    }
  }

  const graph = byTag('script').filter(s => attr(s, 'type') === 'application/ld+json').flatMap(s => JSON.parse(text(s))['@graph']);
  const page = graph.find(n => n.url === loc && !['WebSite', 'Organization'].includes(n['@type']));
  assert.equal(graph.find(n => n['@type'] === 'Organization')?.logo, origin + '/icon.png', path);
  assert(page, path + ' 缺少页面结构化数据');
  assert.equal(page.dateModified, lastmod, path + ' 修订日期与站点地图不符');
  assert(!page.datePublished || !lastmod || page.datePublished <= lastmod, path + ' 日期倒挂');
  assert(!graph.some(n => n['@type'] === 'VideoObject') || nodes.some(n => ['video', 'iframe', 'embed', 'object'].includes(n.tagName)),
    path + ' 视频标记缺少对应播放器');
  if (/^\/(events|threads)\/[^/]+\/$/.test(zhPath)) assert.equal(page['@type'], 'Article', path);
  if (page['@type'] === 'Article') {
    articles++;
    assert.equal(page.image?.url, card, path + ' 文章配图不一致');
    for (const [field, key] of [['datePublished', 'data-published'], ['dateModified', 'data-modified']]) {
      const date = byTag('time').find(t => attr(t, key) !== undefined);
      assert.equal(attr(date, 'datetime'), page[field], path + ' 署期有误 ' + field);
    }
    const qa = nodes.find(n => attr(n, 'class') === 'ms-faq');
    if (zhPath.startsWith('/events/')) {
      const anchor = byTag('a').find(a => attr(a.parentNode, 'class') === 'ms-chron');
      const source = attr(anchor, 'href');
      assert(source && !records.has(source), path + ' 大事记定位链接缺失或重复');
      records.set(source, loc);
    }
    for (const dd of qa ? [...elements(qa)].filter(n => n.tagName === 'dd') : []) {
      const sources = [...elements(dd)].filter(n => n.tagName === 'a').map(a => attr(a, 'href'));
      assert(sources.length && sources.every(url => page.citation.includes(url)), path + ' 事实核对缺少出处');
      questions++;
    }
  }
  if (page['@type'] === 'Dataset') {
    assert(page.license && page.distribution?.length, path + ' 数据缺少许可或下载链接');
    for (const d of page.distribution) assert(existsSync('dist' + new URL(d.contentUrl).pathname), d.contentUrl);
  }
  if (zhPath === '/' || zhPath.startsWith('/stories/')) {
    const parts = byTag('li').filter(n => attr(n, 'class') === 'moment');
    const items = page.mainEntity.itemListElement;
    assert(parts.length && parts.length === items.length, path + ' 故事与结构化数据不符');
    for (const [i, part] of parts.entries()) {
      const id = Number(attr(part, 'id').replace('moment-', ''));
      const anchor = (en ? '/en' : '') + '/chronicle/#e' + id;
      const link = [...elements(part)].find(n => n.tagName === 'a' && attr(n, 'class') === 'record-link');
      if (!milestoneIds.has(id)) {
        assert.equal(items[i].url, origin + anchor, path);
        continue;
      }
      assert(text(link).trim() && origin + attr(link, 'href') === items[i].url, path + ' 缺少档案直链 #' + id);
      moments.push([anchor, items[i].url]);
      storyLinks++;
    }
  }
  ids.set(path, new Set(nodes.map(n => attr(n, 'id')).filter(Boolean)));
  const targets = new Set();
  for (const a of byTag('a')) {
    const href = attr(a, 'href');
    if (!href || attr(a, 'rel')?.includes('nofollow')) continue;
    const url = new URL(href, loc);
    if (url.origin !== origin || url.search) continue;
    if (!sitemap.has(url.pathname)) {
      assert(existsSync('dist' + url.pathname), path + ' 链接目标不存在 ' + href);
      continue;
    }
    if (url.hash) anchors.push([path, url.pathname, decodeURIComponent(url.hash.slice(1))]);
    if (sameLanguage(path, url.pathname)) targets.add(url.pathname);
  }
  outgoing.set(path, targets);
}
assert.equal(outgoing.size, sitemap.size, '站点地图和可索引文件数量不一致');
assert.equal(records.size, milestoneIds.size * 2, '里程碑档案数量与双语事件库不一致');
for (const [anchor, url] of moments) assert.equal(records.get(anchor), url, '故事链接到错误档案 ' + anchor);
for (const [from, to, id] of anchors) assert(ids.get(to)?.has(id), from + ' 锚点不存在 ' + to + '#' + id);
const depths = new Map([['/', 0], ['/en/', 0]]);
for (const [path, depth] of depths) {
  for (const dest of outgoing.get(path)) if (!depths.has(dest)) depths.set(dest, depth + 1);
}
for (const path of sitemap.keys()) assert(depths.get(path) <= 2, path + ' 从同语种首页两步内不可达');
console.log(`✓ SEO 检查通过：${sitemap.size} 页、${articles} 篇文章、${cards.size} 张分享图、${questions} 条带来源问答、${storyLinks} 处故事档案链接，首页最远 ${Math.max(...depths.values())} 步`);
