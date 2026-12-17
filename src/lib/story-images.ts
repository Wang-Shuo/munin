// 原画与缩略图保留稳定网址。静态端点只生成补充的设备尺寸，所有语言共用。
import { readdirSync } from 'node:fs';

const files = new Set(readdirSync('public/images/stories'));
export const storyArt = [...files].filter(name => name.endsWith('.webp') && !name.endsWith('-small.webp')).map(name => name.slice(0, -5));
const thumbs = [240, 336];
const covers = [640, 960, 1120];
export const storyWidths = [...thumbs, ...covers];

export function storyImage(slug: string, thumbnail = false) {
  const name = storyArt.includes(slug) ? slug : 'reasoning';
  const src = (w: number) => {
    if (w === 1374) return `/images/stories/${name}.webp`;
    if (w === 480 && files.has(`${name}-small.webp`)) return `/images/stories/${name}-small.webp`;
    return `/images/story-sizes/${name}-${w}.webp`;
  };
  const medium = files.has(`${name}-small.webp`) ? [480] : [];
  const widths = thumbnail ? [...thumbs, ...medium, covers[0]] : [...medium, ...covers, 1374];
  return {
    src: src(thumbnail ? medium[0] ?? thumbs[1] : 1374),
    srcset: widths.map(w => `${src(w)} ${w}w`).join(', '),
    // 对应 stories.css 的封面与目录列宽，包含手机横屏和分屏布局。
    sizes: thumbnail
      ? '(max-width: 760px) min(26.1vw, 145px), (max-width: 900px) 22vw, min(15.5vw, 215px)'
      : '(max-width: 519px) min(79.2vw, 370px), (max-width: 760px) 36vw, (max-width: 1060px) 43vw, min(44.7vw, 680px)',
  };
}
