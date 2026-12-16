// 以原图的位置为准。字体、语言或系列改变后，只平移压住点或其他文字的标签。
export function placeLabels(svg: SVGSVGElement) {
  const visible = (selector: string) => [...svg.querySelectorAll<SVGGraphicsElement>(selector)]
    // WebKit 也会给隐藏系列的 SVG 子节点返回尺寸，须排除整个分组。
    .filter(node => node.getClientRects().length && getComputedStyle(node.parentElement!).display !== 'none');
  // Chromium 的 SVGRect 只有 x/y/width/height，转换后再按四条边判交。
  const measure = (node: SVGGraphicsElement) => DOMRect.fromRect(node.getBBox());
  const occupied = visible('.c-dot, .c-tick, .c-note, circle.c-anno').map(measure);
  const { width, height } = svg.viewBox.baseVal;
  const labels = visible('.c-label, .c-anno-text').map(node => ({ node, box: measure(node) }));
  const offsets = [[0, 0], [0, -7], [0, 7], [0, -12], [0, 12], [0, -17], [0, 17],
    [14, 0], [-14, 0], [14, 10], [-14, -10], [0, -23], [0, 23], [0, -29], [0, 29], [20, -30], [-20, 30]];
  // 密集的价格曲线在最右侧还可能有相邻发布的多款模型。
  for (const d of [22, 34, 48]) {
    for (const dy of [0, -16, 16, -34, 34, -50, 50]) offsets.push([d, dy], [-d, dy]);
  }
  for (const { node, box } of labels) {
    const x = Math.max(2, Math.min(box.x, width - box.width - 2));
    let position = new DOMRect(x, box.y, box.width, box.height);
    for (const [dx, dy] of offsets) {
      const candidate = new DOMRect(x + dx, box.y + dy, box.width, box.height);
      if (candidate.left < 1 || candidate.right > width) continue;
      if (candidate.top < 1 || candidate.bottom >= height) continue;
      if (!occupied.some(r => candidate.left < r.right + 1 && candidate.right > r.left - 1
        && candidate.top < r.bottom + 1 && candidate.bottom > r.top - 1)) {
        position = candidate;
        break;
      }
    }
    const dx = position.x - box.x;
    const dy = position.y - box.y;
    if (dx || dy) node.setAttribute('transform', `translate(${dx} ${dy})`);
    else node.removeAttribute('transform');
    occupied.push(position);
  }
}
