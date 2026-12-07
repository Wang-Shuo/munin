// 全站基础脚本：天数计数器、入场动画、减少动态视频暂停、深浅色切换、语言切换保留状态、订阅地址复制、轻量埋点。
import { todayDay } from '../lib/dates';
import { initAnalytics } from './analytics';

export function initBase() {
  initAnalytics();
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

  // 减少动态效果时，循环视频只显示封面
  if (still) {
    document.querySelectorAll<HTMLVideoElement>('video[data-motion-video]').forEach((v) => {
      v.autoplay = false;
      v.pause();
    });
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
      const color = dark ? '#151613' : '#e5e1d8';
      document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => (m.content = color));
    }
  };
  syncThemeMeta(isDark());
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
      langLink.setAttribute('href', `${baseHref}${location.search}${location.hash}`);
    };
    langLink.addEventListener('pointerenter', syncLangHref);
    langLink.addEventListener('focus', syncLangHref);
    langLink.addEventListener('click', syncLangHref);
  }

  // 复制地址（页脚、关于页与单条事件共用）：按钮带 data-copy，支持相对路径自动补全为当前域名；
  // 旁边的 role=status 或全站共享的 data-copy-live 念出“已复制”；剪贴板不可用时退回选中目标文本
  const sharedStatus = document.querySelector<HTMLElement>('[data-copy-live]');
  document.querySelectorAll<HTMLButtonElement>('button[data-copy]').forEach((copyBtn) => {
    const label = copyBtn.textContent?.trim() ?? '';
    const status = copyBtn.parentElement?.querySelector<HTMLElement>('[role="status"]') ?? sharedStatus;
    let timer = 0;
    copyBtn.addEventListener('click', async () => {
      const raw = copyBtn.dataset.copy ?? '';
      const text = raw.startsWith('/') ? new URL(raw, location.origin).href : raw;
      try {
        await navigator.clipboard.writeText(text);
        const done = copyBtn.dataset.done ?? label;
        copyBtn.textContent = done;
        if (status) status.textContent = done;
        clearTimeout(timer);
        timer = window.setTimeout(() => {
          copyBtn.textContent = label;
          if (status) status.textContent = '';
        }, 2000);
      } catch {
        const target = copyBtn.dataset.copyTarget ? document.getElementById(copyBtn.dataset.copyTarget) : null;
        if (target) getSelection()?.selectAllChildren(target);
      }
    });
  });
}
