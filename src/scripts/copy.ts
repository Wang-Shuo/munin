import { docLang } from '../i18n';
import { todayDay, isoOfDay } from '../lib/dates';

export function initCopy() {
  // 复制地址（页脚、关于页与单条事件共用）：按钮带 data-copy，支持相对路径自动补全为当前域名；
  // 旁边的 role=status 或全站共享的 data-copy-live 念出“已复制”。写入失败时插入手动复制区。
  const sharedStatus = document.querySelector<HTMLElement>('[data-copy-live]');
  const zh = docLang() === 'zh';
  let manual: HTMLElement | undefined;
  function offerCopy(button: HTMLButtonElement, text: string) {
    const box = document.createElement('div');
    box.className = 'ev-copy-manual';
    const label = document.createElement('label');
    const kind = button.dataset.copyKind;
    label.textContent = kind === 'citation' ? (zh ? '请手动复制引用' : 'Copy this citation manually')
      : kind === 'embed' ? (zh ? '请手动复制嵌入码' : 'Copy this embed code manually')
      : (zh ? '请手动复制链接' : 'Copy this link manually');
    label.htmlFor = 'ev-copy-url';
    const field = document.createElement('input');
    field.id = label.htmlFor;
    field.readOnly = true;
    field.value = text;
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = zh ? '关闭' : 'Close';
    const dismiss = () => {
      box.remove();
      manual = undefined;
      if (sharedStatus) sharedStatus.textContent = '';
      button.focus();
    };
    close.addEventListener('click', dismiss);
    box.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') dismiss();
    });
    field.addEventListener('click', () => field.select());
    box.append(label, field, close);
    button.parentElement!.after(box);
    manual = box;
    box.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    field.focus({ preventScroll: true });
    field.select();
    if (sharedStatus) sharedStatus.textContent = zh ? '内容已选中，请手动复制。' : 'Text selected. Copy it manually.';
  }
  let lastRequest = 0;
  document.querySelectorAll<HTMLButtonElement>('button[data-copy]').forEach((copyBtn) => {
    const label = copyBtn.textContent?.trim() ?? '';
    const status = copyBtn.parentElement?.querySelector<HTMLElement>('[role="status"]') ?? sharedStatus;
    let timer = 0;
    copyBtn.addEventListener('click', async () => {
      const request = ++lastRequest;
      if (manual && sharedStatus) sharedStatus.textContent = '';
      manual?.remove();
      manual = undefined;
      clearTimeout(timer);
      copyBtn.textContent = label;
      if (status) status.textContent = '';
      const accessed = copyBtn.hasAttribute('data-cite-entry')
        ? (zh ? '  访问日期 ' : '  Accessed ') + isoOfDay(todayDay()) : '';
      const raw = (copyBtn.dataset.copy ?? '') + accessed;
      const text = raw.startsWith('/') ? new URL(raw, location.origin).href : raw;
      try {
        await navigator.clipboard.writeText(text);
        if (request !== lastRequest) return;
        const done = copyBtn.dataset.done ?? label;
        copyBtn.textContent = done;
        if (status) status.textContent = done;
        timer = window.setTimeout(() => {
          copyBtn.textContent = label;
          if (status && status.textContent === done) status.textContent = '';
        }, 2000);
      } catch {
        if (request !== lastRequest || !copyBtn.getClientRects().length) return;
        const target = copyBtn.dataset.copyTarget ? document.getElementById(copyBtn.dataset.copyTarget) : null;
        if (target) getSelection()?.selectAllChildren(target);
        else offerCopy(copyBtn, text);
      }
    });
  });
}
