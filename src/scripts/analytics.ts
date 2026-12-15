// 轻量隐私友好交互埋点：统一观测自然搜索着陆、深读率、一手来源外链、开放数据下载与图表交互。
// 零第三方硬依赖：当配置了 GA4（window.gtag）或 Plausible（window.plausible）时自动上报，
// 否则仅在浏览器内派发 munin:track 事件，零网络开销。
import { docLang } from '../i18n';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    plausible?: (event: string, opts?: { props?: Record<string, string | number | boolean> }) => void;
  }
}

export type TrackProps = Record<string, string | number | boolean>;

function classifyReferrer(ref: string): string | null {
  if (!ref) return null;
  try {
    const h = new URL(ref).hostname.toLowerCase();
    if (h === location.hostname) return null;
    if (h.includes('google.')) return 'google';
    if (h.includes('bing.com')) return 'bing';
    if (h.includes('perplexity.ai')) return 'perplexity';
    if (h.includes('chatgpt.com') || h.includes('openai.com')) return 'chatgpt';
    if (h.includes('duckduckgo.com')) return 'duckduckgo';
    if (h.includes('baidu.com')) return 'baidu';
    if (h.includes('yandex.')) return 'yandex';
    if (h === 't.co' || h.includes('x.com') || h.includes('twitter.com')) return 'x';
    if (h.includes('news.ycombinator.com')) return 'hackernews';
    if (h.includes('reddit.com')) return 'reddit';
    if (h.includes('github.com')) return 'github';
    return h;
  } catch {
    return null;
  }
}

export function track(event: string, props: TrackProps = {}) {
  const detail = {
    lang: docLang(),
    path: location.pathname,
    ...props,
  };
  try {
    window.gtag?.('event', event, detail);
    window.plausible?.(event, { props: detail });
    window.dispatchEvent(new CustomEvent('munin:track', { detail: { event, ...detail } }));
  } catch {}
}

export function initAnalytics() {
  // 1. 识别外部自然搜索 / AI 搜索引擎 / 社区着陆
  const source = classifyReferrer(document.referrer);
  if (source) track('organic_landing', { source });

  // 2. 深读率（停留 >= 30 秒且滚动深度 >= 50%，仅触发一次）
  let stayed30s = false;
  let scrolled50 = false;
  let engagedSent = false;
  const maybeSendEngaged = () => {
    if (engagedSent || !stayed30s || !scrolled50) return;
    engagedSent = true;
    track('engaged_read');
    window.removeEventListener('scroll', onScroll);
  };
  const onScroll = () => {
    const scrollable = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (window.scrollY / scrollable >= 0.5) {
      scrolled50 = true;
      maybeSendEngaged();
    }
  };
  window.setTimeout(() => {
    stayed30s = true;
    onScroll();
    maybeSendEngaged();
  }, 30_000);
  window.addEventListener('scroll', onScroll, { passive: true });

  // 3. 委托监听高价值交互事件
  document.addEventListener('click', (ev) => {
    const target = ev.target as Element | null;
    if (!target) return;

    const langSwitch = target.closest<HTMLAnchorElement>('[data-lang-switch]');
    if (langSwitch) {
      track('lang_switch', { to: langSwitch.getAttribute('hreflang') ?? '' });
      return;
    }

    const copyBtn = target.closest<HTMLButtonElement>('button[data-copy]');
    if (copyBtn) {
      const raw = copyBtn.dataset.copy ?? '';
      if (raw.includes('rss.xml')) track('rss_copy', { feed: raw });
      else track('asset_export', { kind: 'copy_link', target: raw });
      return;
    }

    const segBtn = target.closest<HTMLButtonElement>('.seg-btn');
    if (segBtn) {
      track('chart_interact', { action: 'toggle', label: segBtn.textContent?.trim() ?? '' });
      return;
    }

    const link = target.closest<HTMLAnchorElement>('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') ?? '';
    if (/\.(json|csv)(\?|$)/i.test(href)) {
      track('asset_export', { kind: 'download', file: href });
      return;
    }
    if (link.matches('[data-original], .ev-src, .chart-src a, .ev-video, .ev-echo-by a')) {
      let host = '';
      try {
        host = new URL(link.href).hostname.replace(/^www\./, '');
      } catch {}
      track('source_outbound', { host });
    }
  });

  // 4. 展开图表原始数据表
  document.querySelectorAll<HTMLDetailsElement>('details.chart-table').forEach((el) => {
    el.addEventListener('toggle', () => {
      if (el.open) track('chart_interact', { action: 'open_table' });
    });
  });
}
