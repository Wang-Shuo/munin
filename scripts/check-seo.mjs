import { checkEditions } from './check-editions.mjs';
// 校验实际交付的 HTML、XML 和图片。无网络、浏览器或第三方凭据依赖。
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { parse } from 'parse5';
import sax from 'sax';
import sharp from 'sharp';
import YAML from 'yaml';
import { checkDatasets } from './check-datasets.mjs';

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
const directories = new Map(), pairs = new Map();
const datasetPages = new Map();
const evidence = new Map();
const llms = read('/llms.txt');
const notes = read('/llms-full.txt').split(/^### /m);
const downloads = ['summaries.json', 'per-event.csv', 'measure.py'].map(file => '/data/token-study/' + file);
const dossierIds = new Set(Object.keys(YAML.parse(readFileSync('src/data/dossiers.yaml', 'utf8'))).map(Number));
const dossierSlugs = YAML.parse(readFileSync('src/data/dossiers.yaml', 'utf8'));
const perspectiveSlugs = new Set(Object.keys(YAML.parse(readFileSync('src/data/perspectives.yaml', 'utf8')).entries).map(id => dossierSlugs[id]));
let articles = 0, questions = 0, storyLinks = 0, reasons = 0;

// 快照独立于每天增长的事件库。逐条分词与整批分词的边界不同，不把 CSV 求和当作整批计费量。
function checkTokenStudy() {
  const study = JSON.parse(readFileSync('src/lib/pairs/token-study.json', 'utf8'));
  const [snapshot, csv, script] = downloads.map(read);
  const samples = JSON.parse(snapshot);
  const [header, ...rows] = csv.trim().split(/\r?\n/);
  assert.equal(header, ['event_id', 'language', ...study.encodings, 'change_in_tokens'].join(','));
  assert.equal(samples.length, study.size);
  assert.equal(new Set(samples.map(s => s.id)).size, study.size, '分词快照有重复事件');
  assert.equal(rows.length, study.size * 2, '分词 CSV 缺少双语记录');
  assert(script.includes('tiktoken=='), '分词复算脚本缺少依赖版本');
  for (const [i, lang] of ['zh', 'en'].entries()) {
    const { example, fewer, more } = study[lang];
    const changes = samples.map((sample, j) => {
      const [id, code, ...values] = rows[i * study.size + j].split(',');
      const [a, b, change] = values.map(Number);
      assert(sample[lang]?.trim() && Number(id) === sample.id && code === lang && a > 0 && b > 0 && change === b - a,
        '分词快照与 CSV 不符 ' + lang + ' #' + sample.id);
      if (j === 0) {
        assert(example.every(pieces => pieces.map(p => p.text).join('') === sample[lang]), '分词示例原文不符');
        assert.deepEqual(example.map(pieces => pieces.reduce((sum, p) => sum + p.n, 0)), [a, b], '分词示例计数不符');
      }
      return change;
    });
    assert.equal(changes.filter(n => n < 0).length, fewer, lang + ' 分词减少数不符');
    assert.equal(changes.filter(n => n > 0).length, more, lang + ' 分词增加数不符');
  }
}
checkTokenStudy();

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
      const observations = byTag('a').filter(n => attr(n, 'class') === 'ms-observation');
      evidence.set(path, observations.map(link => new URL(attr(link, 'href'), origin)));
    }
    // 编者判断的每个出处同样进入结构化引用，双语页面都要有。
    const why = nodes.find(n => attr(n, 'id') === 'why');
    if (zhPath.startsWith('/events/')) {
      assert.equal(Boolean(why), perspectiveSlugs.has(zhPath.split('/')[2]), path + ' 「为什么重要」与 perspectives.yaml 不符');
    }
    for (const a of why ? [...elements(why)].filter(n => n.tagName === 'a') : []) {
      assert(page.citation.includes(attr(a, 'href')), path + ' 「为什么重要」的出处未进入结构化引用 ' + attr(a, 'href'));
      reasons++;
    }
    for (const dd of qa ? [...elements(qa)].filter(n => n.tagName === 'dd') : []) {
      // 同一组问答末尾还有站内接读链接。所有原文都须进入结构化引用。
      const sources = [...elements(dd)].filter(n => n.tagName === 'a').map(a => attr(a, 'href'))
        .filter(url => !url?.startsWith('/'));
      assert(sources.length && sources.every(url => page.citation.includes(url)), path + ' 事实核对缺少出处');
      questions++;
    }
  }
  if (page['@type'] === 'Dataset') {
    assert(page.license && page.distribution?.length, path + ' 数据缺少许可或下载链接');
    for (const d of page.distribution) assert(existsSync('dist' + new URL(d.contentUrl).pathname), d.contentUrl);
    if (zhPath.startsWith('/data/')) datasetPages.set(path, { page, nodes });
  }
  if (zhPath === '/') {
    const directory = nodes.find(n => attr(n, 'id') === 'comparisons');
    const list = page.hasPart?.mainEntity ?? page.hasPart;
    assert(directory && list?.['@type'] === 'ItemList', path + ' 缺少原创对读目录');
    const links = [...elements(directory)].filter(n => n.tagName === 'a');
    const items = list.itemListElement;
    assert.equal(list.numberOfItems, links.length, path + ' 对读数量不符');
    assert.equal(items.length, links.length);
    for (const [i, { name, url, position }] of items.entries()) {
      const href = attr(links[i], 'href');
      assert(items[i]['@type'] === 'ListItem' && position === i + 1 && name && text(links[i]).trim().endsWith(name) && url === origin + href &&
        sameLanguage(path, href) && new URL(url).hash, path + ' 对读目录与结构化数据不符 ' + url);
      assert(llms.includes(`[${name}](${url})`), 'llms.txt 缺少对读入口 ' + url);
    }
    directories.set(path, new Map(items.map(item => [item.url.slice(origin.length), item.name])));
    assert.equal(directories.get(path).size, items.length, path + ' 对读链接重复');
  }
  for (const pair of nodes.filter(n => attr(n, 'data-pair') !== undefined)) {
    const id = attr(pair, 'id');
    const href = path + '#' + id;
    const content = [...elements(pair)];
    assert(id && !pairs.has(href) && content.some(n => attr(n, 'data-copy') === href), href + ' 对读锚点或复制链接有误');
    const name = text(content.find(n => n.tagName === 'h2')).trim();
    const refs = new Set(content.filter(n => attr(n, 'data-original') !== undefined).map(n => attr(n, 'href')));
    assert(refs.size >= 2 && [...refs].every(url => page.citation?.includes(url)), href + ' 对读缺少来源或结构化引用');
    const section = page.hasPart;
    const summary = text(content.find(n => attr(n, 'class') === 'pair-summary')).trim();
    assert.equal(section?.['@type'], 'WebPageElement', href);
    assert.equal(section['@id'], origin + href);
    assert.equal(section.name, name);
    assert.equal(section.description, summary);
    assert.deepEqual(new Set(section.citation), refs, href + ' 对读图文与结构化来源不一致');
    if (id === 'token-bill') {
      const files = content.filter(n => attr(n, 'download') !== undefined).map(n => attr(n, 'href'));
      assert.deepEqual(new Set(files), new Set(downloads), href + ' 分词实验下载不全');
      for (const file of files) refs.add(origin + file);
    }
    if (en) {
      const note = notes.find(s => s.startsWith(`[${name}](${origin + href})\n`));
      assert(summary && note?.includes(summary), 'llms-full.txt 缺少对读结论 ' + href);
      const urls = [...note.matchAll(/\]\((https:\/\/[^)]+)\)/g)].slice(1).map(m => m[1]);
      assert.deepEqual(new Set(urls), refs, 'llms-full.txt 与对读来源不符 ' + href);
    }
    pairs.set(href, { name, refs });
  }
  if (zhPath === '/') {
    const storySection = nodes.find(n => attr(n, 'id') === 'stories');
    const storyCards = storySection ? [...elements(storySection)].filter(n => n.tagName === 'a' && attr(n, 'class') === 'story-card') : [];
    const storyList = page.mainEntity;
    assert(storyCards.length > 0 && storyList?.['@type'] === 'ItemList' && storyList.itemListElement.length === storyCards.length, path + ' 首页故事索引与结构化数据不符');
  }
  if (zhPath.startsWith('/stories/')) {
    const parts = byTag('li').filter(n => attr(n, 'class') === 'moment');
    const items = page.mainEntity.itemListElement;
    assert(parts.length && parts.length === items.length, path + ' 故事与结构化数据不符');
    for (const [i, part] of parts.entries()) {
      const id = Number(attr(part, 'id').replace('moment-', ''));
      const anchor = (en ? '/en' : '') + '/chronicle/#e' + id;
      const link = [...elements(part)].find(n => n.tagName === 'a' && attr(n, 'class') === 'record-link');
      if (!dossierIds.has(id)) {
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
checkEditions({ read, origin, elements, attr, text });
checkDatasets({ pages: datasetPages, read, origin, elements, attr, text, llms, notes });
// 图表中精选的里程碑必须能返回同一图。同主题的泛链接不能替代这条回路。
let journeys = 0;
for (const [path, { nodes }] of datasetPages) {
  const related = nodes.find(n => attr(n, 'class') === 'ds-events');
  if (!related) continue;
  for (const a of elements(related)) {
    if (a.tagName !== 'a') continue;
    const record = attr(a, 'href');
    if (!/^\/(en\/)?events\//.test(record)) continue;
    const back = evidence.get(record)?.find(link => link.pathname === path && link.hash === '#chart');
    assert(back, record + ' 缺少精选图表回链 ' + path);
    const id = back.searchParams.get('point');
    if (id) assert(nodes.some(n => attr(n, 'data-point-id') === id), '图表回链缺少对应样本 ' + back.href);
    journeys++;
  }
}
assert(journeys > 0 && journeys % 2 === 0, '精选图表回链缺失');
console.log('✓ 已核对 ' + journeys + ' 条双语里程碑与图表回链');

const updates = YAML.parse(readFileSync('src/data/updates.yaml', 'utf8')).slice(0, 60);
for (const lang of ['zh', 'en']) {
  const prefix = lang === 'en' ? '/en' : '';
  const feed = sax.parser(true, { trim: true });
  const items = [];
  let item, tag;
  feed.onopentag = ({ name }) => {
    tag = name;
    if (name === 'item') item = {};
  };
  feed.ontext = value => { if (item) item[tag] = (item[tag] ?? '') + value; };
  feed.onclosetag = name => {
    if (name === 'item') { items.push(item); item = undefined; }
  };
  feed.write(read(prefix + '/updates.xml')).close();
  assert.equal(items.length, updates.length);
  updates.forEach((note, i) => {
    const entry = items[i];
    assert.equal(entry.guid, 'munin-' + lang + '-update-' + note.id);
    assert.equal(entry.title, note.title[lang]);
    assert.equal(entry.description, note.body[lang]);
    const target = new URL(entry.link);
    assert.equal(entry.link, origin + prefix + (note.path ?? '/about/#update-' + note.id));
    assert(ids.has(target.pathname) && (!target.hash || ids.get(target.pathname).has(target.hash.slice(1))), entry.link);
    assert(ids.get(prefix + '/about/').has('update-' + note.id));
  });
}
assert.equal(records.size, dossierIds.size * 2, '档案页数量与登记的网址不一致');
for (const [anchor, url] of moments) assert.equal(records.get(anchor), url, '故事链接到错误档案 ' + anchor);
for (const [from, to, id] of anchors) assert(ids.get(to)?.has(id), from + ' 锚点不存在 ' + to + '#' + id);
assert.deepEqual([...directories.get('/en/').keys()], [...directories.get('/').keys()].map(href => '/en' + href), '双语对读目录顺序或锚点不符');
const searchable = JSON.parse(read('/data/comparisons.json'));
for (const lang of ['zh', 'en']) {
  const prefix = lang === 'zh' ? '' : '/en';
  assert.deepEqual(searchable.map(item => [prefix + item.path, item.title[lang]]),
    [...directories.get(prefix + '/').entries()], '对读搜索与首页目录不一致 ' + lang);
}
assert(pairs.size >= 10 * 2, '缺少双语原创对读');
for (const [href, { name, refs }] of pairs) {
  const en = href.startsWith('/en/');
  assert.equal(directories.get(en ? '/en/' : '/').get(href), name, '对读未在同语种目录中列出 ' + href);
  assert.deepEqual(pairs.get(en ? href.slice(3) : '/en' + href)?.refs, refs, '双语对读出处不一致 ' + href);
}
const depths = new Map([['/', 0], ['/en/', 0]]);
for (const [path, depth] of depths) {
  for (const dest of outgoing.get(path)) if (!depths.has(dest)) depths.set(dest, depth + 1);
}
for (const path of sitemap.keys()) assert(depths.get(path) <= 2, path + ' 从同语种首页两步内不可达');
console.log(`✓ SEO 检查通过：${sitemap.size} 页、${articles} 篇文章、${cards.size} 张分享图、${questions} 条带来源问答、${reasons} 条里程碑判断出处、${storyLinks} 处故事档案链接、${directories.get('/').size} 组双语对读入口，首页最远 ${Math.max(...depths.values())} 步`);
