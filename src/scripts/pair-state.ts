// 只有会改变读数或比较条件的控件参与分享。猜答案和展开出处仍是本次阅读的状态。
export function bindPairState(pair: HTMLElement) {
  const copy = pair.querySelector<HTMLButtonElement>('button[data-copy]')!;
  const anchor = new URL(copy.dataset.copy!, location.origin);
  const groups = [...pair.querySelectorAll<HTMLElement>('[data-pair-param]')].map(group => ({
    key: group.dataset.pairParam!,
    choices: [...group.querySelectorAll<HTMLInputElement>('input[type=radio]')]
      .filter(input => input.closest('[data-pair-param]') === group),
  }));
  if (!groups.length) return;

  function refresh() {
    const params = new URLSearchParams(location.search);
    const share = new URL(anchor);
    for (const { key, choices } of groups) {
      const chosen = choices.find(input => input.value === params.get(key));
      const selected = chosen ?? choices.find(input => input.defaultChecked)!;
      selected.checked = true;
      // 仅分享本题认可的选项，不携带来路、筛选条件或无效参数。
      if (chosen) share.searchParams.set(key, chosen.value);
    }
    copy.dataset.copy = share.pathname + share.search + share.hash;
  }
  pair.addEventListener('change', event => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !target.checked) return;
    const group = groups.find(item => item.choices.includes(target));
    if (!group) return;
    const url = new URL(location.href);
    url.hash = anchor.hash;
    // 分词实验的默认语种取决于页面语言。明确选过哪种摘要，切语言时仍看同一批文本。
    if (target.defaultChecked && group.key !== 'sample') url.searchParams.delete(group.key);
    else url.searchParams.set(group.key, target.value);
    if (group.key === 'image' && target.value !== 'post') url.searchParams.delete('signal');
    history.replaceState(history.state, '', url);
    refresh();
    window.dispatchEvent(new CustomEvent('munin:pair-change', { detail: group.key }));
  });
  refresh();
  window.addEventListener('munin:metric-change', refresh);
  window.addEventListener('pageshow', refresh);
  window.addEventListener('popstate', refresh);
}
