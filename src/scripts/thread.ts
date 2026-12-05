// 线索详情页脚本：窄屏/宽屏切换年轮位置、条目悬停与滚动同步高亮年轮珠子。
import { getSpiral } from './spiral';

export function initThreadPage() {
  const holder = document.querySelector<HTMLElement>('[data-thread-spiral]');
  const mobileSlot = document.querySelector<HTMLElement>('.t-viz--mobile');
  const side = document.querySelector<HTMLElement>('.t-side');
  if (!holder || !mobileSlot || !side) return;

  const wide = matchMedia('(min-width: 1100px)');
  // 窄屏时把年轮移到导语上方，宽屏时回到左侧粘性栏
  const place = () => (wide.matches ? side : mobileSlot).appendChild(holder);
  place();
  wide.addEventListener('change', place);

  const spiral = getSpiral(holder.querySelector('.spiral'));
  // 读屏：年轮的说明是键盘的用法
  spiral?.root.setAttribute('aria-describedby', 't-ring-keys');
  if (!spiral) return;

  const rows = [...document.querySelectorAll<HTMLElement>('[data-thread-list] .ev')];
  let hovering = false;
  for (const r of rows) {
    r.addEventListener('pointerenter', () => {
      hovering = true;
      spiral.hoverById(Number(r.dataset.id));
    });
    r.addEventListener('pointerleave', () => {
      hovering = false;
      spiral.hover(-1);
    });
  }
  const io = new IntersectionObserver(
    (entries) => {
      if (hovering || !wide.matches) return;
      for (const en of entries) {
        if (en.isIntersecting) spiral.hoverById(Number((en.target as HTMLElement).dataset.id));
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  rows.forEach((r) => io.observe(r));

  const list = document.querySelector('[data-thread-list]');
  if (list) {
    new IntersectionObserver(([en]) => {
      if (!en.isIntersecting && !hovering) spiral.hover(-1);
    }).observe(list);
  }
}
