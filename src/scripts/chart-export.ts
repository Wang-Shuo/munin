// 纯前端图表导出：将页面中的交互 SVG 烘焙当前主题色、标题与 aimunin.com 版权署名，导出为 2× 高清 PNG。
import { docLang } from '../i18n';
import { track } from './analytics';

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

async function exportChartPng(figure: HTMLElement, slug: string, title: string, unit: string) {
  const svg = figure.querySelector<SVGSVGElement>('.chart-svg--wide') ?? figure.querySelector<SVGSVGElement>('.chart-svg');
  if (!svg) return;
  const vb = svg.viewBox.baseVal;
  const svgW = vb?.width || 760;
  const svgH = vb?.height || 360;

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(svgW));
  clone.setAttribute('height', String(svgH));
  // 若窄屏隐藏了 wide SVG，临时显示以正确读取计算样式
  const prevDisplay = svg.style.display;
  const wasHidden = getComputedStyle(svg).display === 'none';
  if (wasHidden) svg.style.display = 'block';
  try {
    inlineComputedStyles(svg, clone);
  } finally {
    if (wasHidden) svg.style.display = prevDisplay;
  }

  const rootStyle = getComputedStyle(document.documentElement);
  const paper = rootStyle.getPropertyValue('--paper').trim() || '#e5e1d8';
  const ink = rootStyle.getPropertyValue('--ink').trim() || '#2a1d17';
  const ink3 = rootStyle.getPropertyValue('--ink-3').trim() || '#6c6359';
  const rule = rootStyle.getPropertyValue('--rule').trim() || 'rgba(42,29,23,0.16)';
  const serif = rootStyle.getPropertyValue('--serif').trim() || 'Georgia, serif';

  const padX = 40;
  const headH = 68;
  const footH = 44;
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

    const canvas = document.createElement('canvas');
    canvas.width = totalW * scale;
    canvas.height = totalH * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(scale, scale);

    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, totalW, totalH);

    // 标题与单位
    ctx.fillStyle = ink;
    ctx.font = `500 22px ${serif}`;
    ctx.textBaseline = 'top';
    ctx.fillText(title, padX, 20);
    if (unit) {
      ctx.fillStyle = ink3;
      ctx.font = `400 13px ${serif}`;
      ctx.fillText(unit, padX, 48);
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
        ? `Source: Munin (aimunin.com/en/data/${slug}/) · Primary sources verified · CC BY 4.0`
        : `来源：AI 纪年 Munin（aimunin.com/data/${slug}/）· 一手来源核验 · CC BY 4.0`;
    ctx.fillStyle = ink3;
    ctx.font = `400 12px ${serif}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(credit, padX, totalH - footH / 2 + 4);

    const pngUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = pngUrl;
    a.download = `munin-${slug}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    track('asset_export', { kind: 'png', slug });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function initChartExport() {
  document.querySelectorAll<HTMLButtonElement>('[data-export-png]').forEach((btn) => {
    if (btn.dataset.exportBound) return;
    btn.dataset.exportBound = '1';
    btn.addEventListener('click', () => {
      const box = btn.closest<HTMLElement>('[data-chart-actions]');
      const figure = btn.closest<HTMLElement>('figure[data-chart]');
      if (!box || !figure) return;
      const slug = box.dataset.exportSlug ?? btn.dataset.exportPng ?? 'chart';
      const title = box.dataset.exportTitle ?? '';
      const unit = box.dataset.exportUnit ?? '';
      exportChartPng(figure, slug, title, unit).catch(() => {});
    });
  });
}
