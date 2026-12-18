import { docLang } from '../../i18n';

function bindComparison(root: HTMLElement) {
  const zh = docLang() === 'zh';
  const fields = Array.from(root.querySelectorAll<HTMLInputElement>('input[type=number]'));
  const totals = root.querySelectorAll<HTMLElement>('[data-total]');
  const result = root.querySelector<HTMLElement>('[data-result]')!;
  const detail = root.querySelector<HTMLElement>('[data-detail]')!;
  const label = root.querySelector<HTMLElement>('[data-example]')!;
  const clear = root.querySelector<HTMLButtonElement>('[data-clear]')!;
  const restore = root.querySelector<HTMLButtonElement>('[data-restore]')!;
  const exampleLabel = label.textContent;
  let example = true;
  const minutes = (n: number) => zh ? `${n} 分钟` : `${n} min`;

  function render() {
    label.textContent = example ? exampleLabel : zh ? '你的记录' : 'Your times';
    const values = fields.map(field => {
      const valid = field.validity.valid && Number.isSafeInteger(field.valueAsNumber);
      field.setAttribute('aria-invalid', String(!valid && (field.value !== '' || field.validity.badInput)));
      return valid ? field.valueAsNumber : NaN;
    });
    const [baseStart, baseReview, aiStart, aiReview] = values;
    const base = baseStart + baseReview;
    const assisted = aiStart + aiReview;
    totals[0].textContent = Number.isFinite(base) ? String(base) : '—';
    totals[1].textContent = Number.isFinite(assisted) ? String(assisted) : '—';

    if (!Number.isFinite(base + assisted)) {
      const invalid = fields.some(field => field.getAttribute('aria-invalid') === 'true');
      result.textContent = invalid
        ? (zh ? '请检查标出的时间。' : 'Check the highlighted times.')
        : (zh ? '填完四个时间就能看到比较。' : 'Enter all four times to compare.');
      detail.textContent = zh
        ? '以整分钟填写，首次送审至少 1 分钟，没有后续修改填 0。'
        : 'Use whole minutes. Enter at least 1 minute before review and 0 if no revisions were needed.';
      return;
    }

    const delta = assisted - base;
    const pct = Math.abs(delta) * 100 / base;
    const relative = pct < 0.1 ? '<0.1%' : `${Number(pct.toFixed(1))}%`;
    const difference = minutes(Math.abs(delta));
    if (delta === 0) {
      result.textContent = zh ? `两项都用了 ${minutes(base)}。` : `Both tasks took ${minutes(base)}.`;
    } else {
      result.textContent = zh
        ? `用 AI 的一项${delta > 0 ? '多花' : '少花'} ${difference}（${relative}）`
        : `The AI-assisted task took ${difference} ${delta > 0 ? 'longer' : 'less'} (${relative}).`;
    }

    const limit = base - aiStart;
    if (limit < 0) {
      detail.textContent = zh
        ? `用 AI 的任务在首次送审时，已经比另一项的全程多用 ${minutes(-limit)}。`
        : `By the first review, the AI-assisted task had already taken ${minutes(-limit)} longer than the entire other task.`;
    } else if (limit === 0) {
      detail.textContent = zh
        ? '用 AI 的任务在首次送审时已经用完另一项的全部时间，再改一分钟就会更慢。'
        : 'The AI-assisted draft took as long as the entire other task. Any revision adds time to the comparison.';
    } else {
      detail.textContent = zh
        ? `用 AI 的任务送审后再改 ${minutes(limit)}就会和另一项打平。${example ? '示例中的' : '你记录的'}修改时间是 ${minutes(aiReview)}。`
        : `The AI-assisted task would tie after ${minutes(limit)} of revisions. ${example ? 'This example includes' : 'You recorded'} ${minutes(aiReview)}.`;
    }
  }

  fields.forEach(field => field.addEventListener('input', () => { example = false; render(); }));
  clear.addEventListener('click', () => {
    fields.forEach(field => { field.value = ''; });
    example = false;
    render();
    fields[0].focus();
  });
  restore.addEventListener('click', () => {
    fields.forEach(field => { field.value = field.defaultValue; });
    example = true;
    render();
  });
  example = fields.every(field => field.value === field.defaultValue);
  render();
  root.querySelectorAll<HTMLElement>('[data-interactive]').forEach(el => { el.hidden = false; });
  root.querySelectorAll<HTMLElement>('[data-static]').forEach(el => { el.hidden = true; });
}

document.querySelectorAll<HTMLElement>('[data-developer-comparison]').forEach(bindComparison);
