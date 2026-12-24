const segmenter = new Intl.Segmenter('zh', { granularity: 'word' });

/**
 * 把大标题拆成交替的普通文字与整组换行的词，奇数项放进 inline-block。
 * 型号（R1 等后缀）不单独排到下一行。空格前的中文短句整组换行，长句按词换行，不拆开「模型」「公司」。
 * 书名号、逗号等标点跟着相邻的词走，不落在行首或行尾。
 */
export function titleWords(title: string): string[] {
  return title.split(/([A-Za-z0-9]+(?:[-.][A-Za-z0-9]+)+|[《（“「]?[\u4e00-\u9fff]{2,}[，。、：；！？》）”」]*)/g).flatMap((part, i, all) => {
    const phrase = part.match(/[\u4e00-\u9fff]+/)?.[0];
    if (i % 2 === 0 || !phrase || (phrase.length <= 7 && (!part.endsWith(phrase) || /^(?:\s|$)/.test(all[i + 1])))) return [part];
    const pieces = [...segmenter.segment(phrase)].map(({ segment }) => segment);
    const [open, close] = part.split(phrase);
    pieces[0] = open + pieces[0];
    pieces[pieces.length - 1] += close;
    return pieces.flatMap((piece, j) => j ? ['', piece] : [piece]);
  });
}
