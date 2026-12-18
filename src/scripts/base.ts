// 全站基础脚本：天数计数器、入场动画、深浅色切换、语言切换保留状态、订阅地址复制、轻量埋点。
import { todayDay, isoOfDay } from '../lib/dates';
import { docLang } from '../i18n';
import { initQuickFind } from './quick-find';
import { initAnalytics } from './analytics';

export function initBase() {
  initAnalytics();
  initQuickFind();
  // 计数器跟着访客的日期走：每天自动 +1，不必重新构建
  const today = todayDay();
  document.querySelectorAll<HTMLElement>('[data-today-count]').forEach((el) => {
    // 开场动画中的计数器由年轮自己从 0 数上来
    if (!el.closest('[data-intro]')) el.textContent = String(today);
  });

  // 入场：每个区块的标题、正文、图依次浮上来。类名由脚本加上，脚本没跑时内容照常显示
  const reveals = [...document.querySelectorAll<HTMLElement>('.reveal, .reveal-pic')];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reveals.length && 'IntersectionObserver' in window && !still) {
    document.documentElement.classList.add('js-reveal');
    const io = new IntersectionObserver(
      (entries) => {
        const entering = entries.filter((en) => en.isIntersecting).map((en) => en.target as HTMLElement);
        entering.forEach((el, i) => {
          el.style.setProperty('--i', String(Math.min(i, 6)));
          el.classList.add('is-in');
          io.unobserve(el);
        });
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    reveals.forEach((el) => io.observe(el));
  }

  // 深浅色切换：同时同步 <meta name="theme-color"> 与按钮的 aria-pressed
  const btn = document.querySelector<HTMLButtonElement>('[data-theme-toggle]');
  const isDark = () => {
    const root = document.documentElement;
    return root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  };
  const syncThemeMeta = (dark: boolean) => {
    btn?.setAttribute('aria-pressed', String(dark));
    if (document.documentElement.dataset.theme) {
      const color = dark ? '#151613' : '#faf9f4';
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => (m.content = color));
    }
  };
  syncThemeMeta(isDark());
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => syncThemeMeta(isDark()));
  btn?.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    syncThemeMeta(next === 'dark');
    try {
      localStorage.setItem('theme', next);
    } catch {}
  });

  // 切换语言时保留当前页面的查询参数与锚点（如 ?cat=模型、#e123、#day=2024-05-13）
  const langLink = document.querySelector<HTMLAnchorElement>('[data-lang-switch]');
  if (langLink) {
    const baseHref = langLink.getAttribute('href') ?? '/';
    const syncLangHref = () => {
      const url = new URL(baseHref, location.origin);
      url.search = location.search;
      url.hash = langLink.dataset.readingAnchor ?? location.hash;
      if (url.hash !== location.hash) {
        url.searchParams.delete('point');
        url.searchParams.delete('measure');
      }
      langLink.setAttribute('href', url.pathname + url.search + url.hash);
    };
    langLink.addEventListener('pointerenter', syncLangHref);
    langLink.addEventListener('focus', syncLangHref);
    langLink.addEventListener('click', syncLangHref);
  }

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
