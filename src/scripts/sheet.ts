// 原生 dialog 保留焦点圈与 Escape。手机上只在标题栏接管下拉，列表仍可自由滚动。
export function bindSheet(dialog: HTMLDialogElement) {
  const handle = dialog.querySelector<HTMLElement>('header, .quick-field')!;
  let start: number | undefined;
  function reset() {
    start = undefined;
    dialog.style.removeProperty('translate');
  }
  handle.addEventListener('pointerdown', (ev) => {
    if (!ev.isPrimary || ev.pointerType !== 'touch' || !matchMedia('(max-width: 760px)').matches
      || (ev.target as Element).closest('button, a')) return;
    start = ev.clientY;
    handle.setPointerCapture(ev.pointerId);
  });
  handle.addEventListener('pointermove', (ev) => {
    if (start !== undefined && handle.hasPointerCapture(ev.pointerId))
      dialog.style.translate = '0 ' + Math.max(0, ev.clientY - start) + 'px';
  });
  handle.addEventListener('pointerup', (ev) => {
    if (start === undefined || !handle.hasPointerCapture(ev.pointerId)) return;
    if (ev.clientY - start > Math.min(dialog.offsetHeight / 3, 75)) dialog.close();
    reset();
  });
  handle.addEventListener('lostpointercapture', reset);
  dialog.addEventListener('close', reset);
  dialog.addEventListener('click', (ev) => {
    if (ev.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (ev.clientY < r.top || ev.clientY > r.bottom || ev.clientX < r.left || ev.clientX > r.right) dialog.close();
  });
}
