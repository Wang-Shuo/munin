// 线索页共用一张年轮。宽屏双向对读，窄屏移到导语上方并保留详情卡。
import { getSpiral } from './spiral';

export function initThreadPage() {
  const holder = document.querySelector<HTMLElement>('[data-thread-spiral]');
  const mobileSlot = document.querySelector<HTMLElement>('.t-viz--mobile');
  const side = document.querySelector<HTMLElement>('.t-side');
  const list = document.querySelector<HTMLElement>('[data-thread-list]');
  if (!holder || !mobileSlot || !side || !list) return;

  const wide = matchMedia('(min-width: 1100px)');
  const spiral = getSpiral(holder.querySelector('.spiral'));
  if (!spiral) return;
  const rows = [...list.querySelectorAll<HTMLElement>('.ev')];
  const byId = new Map(rows.map(row => [Number(row.dataset.id), row]));
  let reading: HTMLElement | undefined;
  let highlighted: HTMLElement | undefined;
  let jumping = false;
  let settleTimer = 0;

  const preview = (row?: HTMLElement) => {
    if (row) spiral.hoverById(Number(row.dataset.id));
    else spiral.hover(-1);
  };

  // 年轮上的鼠标和键盘预览只作标记，不替读者滚动页面。
  spiral.on('hover', ({ hoveredId }) => {
    highlighted?.classList.remove('is-reading');
    highlighted = undefined;
    if (!wide.matches) return;
    if (hoveredId === undefined) {
      if (reading) preview(reading);
      return;
    }
    highlighted = byId.get(hoveredId);
    highlighted?.classList.add('is-reading');
  });

  // 读线经过条目时更新年轮。滚动停止后，移开鼠标仍会回到这一条。
  const syncReading = () => {
    if (!wide.matches || jumping) return;
    const y = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
      + parseFloat(getComputedStyle(rows[0]).scrollMarginTop) + 48;
    const bounds = list.getBoundingClientRect();
    const row = bounds.top <= y && bounds.bottom > y
      ? rows.find(row => row.getBoundingClientRect().bottom > y)
      : undefined;
    if (reading !== row) {
      reading = row;
      preview(reading);
    }
  };
  let frame = 0;
  const schedule = () => {
    if (!wide.matches) return;
    if (jumping) {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        jumping = false;
        syncReading();
      }, 150);
    } else if (!frame) {
      frame = requestAnimationFrame(() => {
        frame = 0;
        syncReading();
      });
    }
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  new ResizeObserver(schedule).observe(list);

  // 只有点击或 Enter 才对齐正文。跳转中经过的其他记录不能抢走高亮。
  const locate = (id: number) => {
    const row = byId.get(id);
    if (!wide.matches || !row) return false;
    jumping = true;
    reading = row;
    preview(row);
    const hash = '#' + row.id;
    if (location.hash !== hash) history.pushState(null, '', hash);
    row.querySelector<HTMLAnchorElement>('.ev-title a')?.focus({ preventScroll: true });
    row.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    schedule();
    return true;
  };

  for (const row of rows) {
    row.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch' && !jumping) preview(row); });
    row.addEventListener('pointerleave', () => { if (!jumping) preview(reading); });
    row.addEventListener('focusin', () => preview(row));
    row.addEventListener('focusout', () => preview(reading));
  }

  const place = () => {
    spiral.closeCard();
    reading = undefined;
    preview();
    (wide.matches ? side : mobileSlot).appendChild(holder);
    spiral.locate = wide.matches ? locate : undefined;
    spiral.root.setAttribute('aria-describedby', wide.matches ? 't-ring-read' : 't-ring-keys');
    syncReading();
  };
  place();
  wide.addEventListener('change', place);
}
