// 分享图只在构建时生成。将站内字体转成字形轮廓，避免 CI 依赖系统字体或浏览器。
import { createRequire } from 'node:module';
import { openSync, type Font } from 'fontkit';

const require = createRequire(import.meta.url);
const latin = openSync('public/fonts/erode-600.woff2') as Font;
const han = new Map<number, Font>();
for (const key of Object.keys(require('@fontsource/noto-serif-sc/unicode.json'))) {
  const subset = key.replace(/[\[\]]/g, '');
  const file = require.resolve(`@fontsource/noto-serif-sc/files/noto-serif-sc-${subset}-600-normal.woff2`);
  const face = openSync(file) as Font;
  for (const code of face.characterSet) han.set(code, face);
}

const glyphs = new Map<string, { path: string; width: number; scale: number }>();
function glyph(char: string) {
  if (!glyphs.has(char)) {
    const cp = char.codePointAt(0)!;
    const font = latin.hasGlyphForCodePoint(cp) ? latin : han.get(cp);
    if (!font) throw new Error(`分享图缺少字形 ${char} (U+${cp.toString(16)})`);
    const g = font.glyphForCodePoint(cp);
    const scale = (font === latin ? 1.11 : 1) / font.unitsPerEm;
    glyphs.set(char, { scale, width: g.advanceWidth * scale, path: g.path.toSVG() });
  }
  return glyphs.get(char)!;
}

function measure(value: string) {
  return [...value].reduce((width, c) => width + glyph(c).width, 0);
}

export function text(value: string, x: number, y: number, size: number, fill: string, maxWidth: number, anchor: 'start' | 'end' | 'middle' = 'start') {
  const width = measure(value);
  const px = Math.min(size, maxWidth / width);
  let at = anchor === 'start' ? 0 : -width / (anchor === 'middle' ? 2 : 1);
  const outlines = [...value].map(c => {
    const g = glyph(c);
    const left = at;
    at += g.width;
    return g.path ? `<path transform="translate(${left} 0) scale(${g.scale})" d="${g.path}"/>` : '';
  }).join('');
  return `<g transform="translate(${x} ${y}) scale(${px} ${-px})" fill="${fill}">${outlines}</g>`;
}

// 中文优先在词边界换行。模型名、单词和句末标点保持完整。
const segmenter = new Intl.Segmenter('zh', { granularity: 'word' });
function words(title: string) {
  const units: string[] = [];
  for (const token of title.match(/[A-Za-z0-9$]+(?:[.\-–/,’][A-Za-z0-9]+)*%?|\p{Script=Han}+|./gu)!) {
    if (/\p{Script=Han}/u.test(token)) {
      for (const part of segmenter.segment(token)) units.push(part.segment);
    } else if (units.length && /^[ 。，？！、：」”’）.,?!:)]$/.test(token)) {
      units[units.length - 1] += token;
    } else units.push(token);
  }
  return units;
}

function balanced(title: string, limit: number) {
  const units = words(title);
  let lines = [''];
  let best = Infinity;
  // 从最少行数开始收窄，尽量均衡各行宽度，避免短词单独占一行。
  for (let width = limit; width > limit * .54; width -= .2) {
    const rows = [''];
    for (const unit of units) {
      const current = rows.at(-1)!;
      if (current && measure((current + unit).trimEnd()) > width && !/[「“(（]$/.test(current)) rows.push(unit);
      else rows[rows.length - 1] += unit;
    }
    const widths = rows.map(line => measure(line.trim()));
    if (Math.max(...widths) > limit) continue;
    const score = rows.length + (Math.max(...widths) - Math.min(...widths)) / limit;
    if (score < best) {
      best = score;
      lines = rows.map(line => line.trim());
    }
  }
  return lines;
}

export function headline(value: string, width: number, maxSize: number, color: string, accent: string, emphasis?: string) {
  // 图表可显式换行以保留完整型号。中文故事沿用封面的语义断点。
  const fixedLines = value.includes('\n') ? value.split('\n') : undefined;
  const split = emphasis && value.includes('？')
    ? value.indexOf('，') + 1 || value.indexOf(emphasis)
    : 0;
  for (let size = maxSize; size >= 24; size -= 2) {
    const limit = width / size;
    if (!fixedLines && measure(value) > limit * 5) continue;
    const lines = fixedLines ?? (split > 0 ? [value.slice(0, split), value.slice(split)] : balanced(value, limit));
    const step = size * 1.2;
    if (!lines[0] || lines.length * step > 290 || lines.some(line => measure(line) > limit)) continue;
    return lines.map((line, i) => {
      const highlighted = emphasis && (line.includes(emphasis) || i === lines.length - 1 && !lines.some(l => l.includes(emphasis)));
      const x = line.startsWith('「') ? 60 - size * .4 : 60;
      return text(line, x, 360 + (i - (lines.length - 1) / 2) * step + size * .34,
        size, highlighted ? accent : color, width);
    }).join('');
  }
  throw new Error(`分享图标题超出排版范围：${value}`);
}
