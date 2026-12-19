// 纯前端图表导出：将页面中的交互 SVG 烘焙当前主题色、标题与 aimunin.com 版权署名，导出为 2× 高清 PNG。
import { docLang } from '../i18n';
import { placeLabels } from './chart-layout';

function inlineComputedStyles(source: Element, clone: Element) {
  const cs = getComputedStyle(source);
  if (cs.display === 'none') {
    clone.setAttribute('display', 'none');
    return;
  }
  const props = [
    'fill',
    'fill-opacity',
    'stroke',
    'stroke-width',
    'stroke-dasharray',
    'stroke-linecap',
    'stroke-linejoin',
    'opacity',
    'font-family',
    'font-size',
    'font-weight',
    'dominant-baseline',
    'text-anchor',
    'paint-order',
  ];
  const styleParts: string[] = [];
  for (const p of props) {
    const v = cs.getPropertyValue(p);
    if (v && v !== 'none' && v !== 'normal') styleParts.push(`${p}:${v}`);
    else if ((p === 'fill' || p === 'stroke') && v === 'none') styleParts.push(`${p}:none`);
  }
  if (styleParts.length) clone.setAttribute('style', styleParts.join(';'));
  const srcKids = source.children;
  const clKids = clone.children;
  for (let i = 0; i < srcKids.length && i < clKids.length; i++) {
    inlineComputedStyles(srcKids[i], clKids[i]);
  }
}

// 与网页复用同一份图例标签和标记种类。窄屏导出同样包含宽图的所有系列。
function drawKey(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, style: CSSStyleDeclaration) {
  ctx.save();
  ctx.translate(x + 9, y);
  const color = (key: string) => style.getPropertyValue(key).trim();
  const hollow = kind === 'hollow' || kind === 'line-faint' || kind === 'diamond';
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = kind === 'accent' ? color('--accent')
    : kind === 'line' || kind === 'diamond' ? color('--ink')
    : kind === 'line-muted' ? color('--chart-s2')
    : kind === 'line-faint' ? color('--chart-s3')
    : kind === 'dot-muted' ? color('--ink-3')
    : color('--ink-4');
  if (kind.startsWith('line') || kind === 'accent') {
    if (kind === 'line-faint') ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(-9, 0);
    ctx.lineTo(9, 0);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = hollow ? color('--paper') : ctx.strokeStyle;
  if (kind === 'diamond') ctx.rotate(Math.PI / 4);
  ctx.beginPath();
  if (kind === 'diamond' || kind === 'line-muted' || kind === 'line-faint') ctx.rect(-3.5, -3.5, 7, 7);
  else ctx.arc(0, 0, 3.5, 0, 2 * Math.PI);
  ctx.fill();
  if (hollow) ctx.stroke();
  ctx.restore();
}

async function exportChartPng(figure: HTMLElement) {
  const slug = figure.dataset.exportSlug!;
  const fixed = figure.dataset.exportEdition;
  const path = (fixed ? 'editions/' + fixed + '/' : '') + slug;
  const group = figure.dataset.group;
  const key = figure.querySelector<HTMLElement>('[data-metric]')?.dataset.metric;
  const label = figure.querySelector('[data-group-btn][aria-pressed="true"]')?.textContent?.trim();
  const title = [figure.dataset.exportTitle, label, figure.dataset.compareLabel].filter(Boolean).join(' · ');
  const unit = figure.dataset.exportUnit;
  const note = figure.dataset.exportNote;
  const query = figure.dataset.exportQuery ? '?' + figure.dataset.exportQuery : key && group ? `?${key}=${group}` : '';
  const reading = figure.dataset.exportReading;
  const svg = figure.querySelector<SVGSVGElement>('.chart-svg--wide') ?? figure.querySelector<SVGSVGElement>('.chart-svg');
  if (!svg) return;
  const vb = svg.viewBox.baseVal;
  const svgW = vb?.width || 760;
  const svgH = vb?.height || 360;

  // 窄屏上暂时显示宽图，按同一套规则避让标注，排除临时的悬停光圈。
  const prevDisplay = svg.style.display;
  let clone: SVGSVGElement;
  try {
    if (getComputedStyle(svg).display === 'none') svg.style.display = 'block';
    placeLabels(svg);
    clone = svg.cloneNode(true) as SVGSVGElement;
    inlineComputedStyles(svg, clone);
    clone.querySelector('.c-hover-ring')?.remove();
    clone.removeAttribute('data-points');
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', String(svgW));
    clone.setAttribute('height', String(svgH));
  } finally {
    svg.style.display = prevDisplay;
  }

  const rootStyle = getComputedStyle(document.documentElement);
  const paper = rootStyle.getPropertyValue('--paper').trim() || '#e5e1d8';
  const ink = rootStyle.getPropertyValue('--ink').trim() || '#2a1d17';
  const ink3 = rootStyle.getPropertyValue('--ink-3').trim() || '#6c6359';
  const rule = rootStyle.getPropertyValue('--rule').trim() || 'rgba(42,29,23,0.16)';
  const serif = rootStyle.getPropertyValue('--serif').trim() || 'Georgia, serif';

  const padX = 40;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const legendFont = '13px ' + rootStyle.getPropertyValue('--sans').trim();
  ctx.font = legendFont;
  let nextX = padX;
  const noteH = note ? 22 : 0;
  let lineY = 82 + noteH;
  const keys = [...figure.querySelectorAll<HTMLElement>('[data-legend]')].map(item => {
    const text = item.dataset.legendLabel ?? item.textContent!.trim();
    const width = ctx.measureText(text).width + 26;
    if (nextX > padX && nextX + width > padX + svgW) {
      nextX = padX;
      lineY += 22;
    }
    const marker = { text, x: nextX, y: lineY, kind: item.dataset.legend! };
    nextX += width + 22;
    return marker;
  });
  const headH = keys.length ? lineY + 16 : 68 + noteH;
  const footH = reading ? 68 : 44;
  const totalW = svgW + padX * 2;
  const totalH = svgH + headH + footH;
  const scale = 2;

  const xml = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });

    canvas.width = totalW * scale;
    canvas.height = totalH * scale;
    ctx.scale(scale, scale);

    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, totalW, totalH);

    // 标题与单位
    ctx.fillStyle = ink;
    ctx.font = `500 22px ${serif}`;
    ctx.textBaseline = 'top';
    ctx.fillText(title, padX, 20, svgW);
    if (unit) {
      ctx.fillStyle = ink3;
      ctx.font = `400 13px ${serif}`;
      ctx.fillText(unit, padX, 48);
    }

    if (note) {
      ctx.fillStyle = ink;
      ctx.font = legendFont;
      ctx.fillText(note, padX, 68, svgW);
    }
    ctx.font = legendFont;
    ctx.fillStyle = ink;
    ctx.textBaseline = 'middle';
    for (const marker of keys) {
      drawKey(ctx, marker.kind, marker.x, marker.y, rootStyle);
      ctx.fillText(marker.text, marker.x + 26, marker.y, svgW - 26);
    }

    // 绘制图表主体
    ctx.drawImage(img, padX, headH, svgW, svgH);

    // 底部署名条（自带来源与 CC BY 4.0，方便媒体与专栏规范引用）
    ctx.strokeStyle = rule;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, totalH - footH + 6);
    ctx.lineTo(totalW - padX, totalH - footH + 6);
    ctx.stroke();

    const lang = docLang();
    const credit =
      lang === 'en'
        ? `Source: Munin (aimunin.com/en/data/${path}/${query}) · Chart CC BY 4.0`
        : `来源：AI 纪年 Munin（aimunin.com/data/${path}/${query}）· 图表 CC BY 4.0`;
    ctx.fillStyle = ink3;
    ctx.font = `400 12px ${serif}`;
    ctx.textBaseline = 'middle';
    if (reading) {
      ctx.fillStyle = ink;
      ctx.font = legendFont;
      ctx.fillText(reading, padX, totalH - 40, svgW);
      ctx.fillStyle = ink3;
    }
    ctx.fillText(credit, padX, totalH - 18, svgW);

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = ['munin', slug, fixed, group].filter(Boolean).join('-') + '.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (!figure.dataset.fixedDate) figure.dispatchEvent(new CustomEvent('munin:png', { bubbles: true, detail: slug }));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function initChartExport() {
  document.querySelectorAll<HTMLButtonElement>('[data-export-png]').forEach((btn) => {
    if (btn.dataset.exportBound) return;
    btn.dataset.exportBound = '1';
    btn.addEventListener('click', () => {
      const figure = btn.closest<HTMLElement>('figure[data-chart]');
      if (!figure) return;
      exportChartPng(figure).catch(() => {
        const label = btn.querySelector('span')!;
        const original = label.textContent;
        label.textContent = docLang() === 'zh' ? '请重试下载' : 'Retry download';
        window.setTimeout(() => { label.textContent = original; }, 2500);
      });
    });
  });
}
