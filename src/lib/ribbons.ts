// 颜色跟着线索走，在切换事件、语言与横竖版时保持一致。
const colors: Record<string, string> = {
  reasoning: '#de3921', open: '#336b9e', china: '#ae681d', agents: '#147969',
  entry: '#9a4355', price: '#8157a3', users: '#ce4826', capital: '#97443e',
  science: '#47764b', embodied: '#5a6091', media: '#b24975', rules: '#496e86', people: '#885e32',
};

export const color = (slug: string) => colors[slug] ?? '#ce3820';
export const ink = (slug: string) => {
  const light = `color-mix(in srgb, ${color(slug)} 86%, black)`;
  const dark = `color-mix(in srgb, ${color(slug)} 55%, white)`;
  return `light-dark(${light}, ${dark})`;
};

const round = (n: number) => Math.round(n * 100) / 100;

/** 每一段的两端收于同一点。手机上按段落高度单独拉伸，不依赖 JS 测字。 */
export function storyRibbon(vertical: boolean, secondary: boolean) {
  const count = vertical ? 14 : 30;
  const point = (x: number, y: number) => vertical ? `${round(y)} ${x}` : `${x} ${round(y)}`;
  const amplitude = (secondary ? -0.48 : 0.67) * 100;
  const at = (x: number, y: number) => point(x, 50 + y * amplitude);
  const twist = secondary ? -0.56 : 1;
  return Array.from({ length: count }, (_, i) => {
    const u = 2 * i / (count - 1) - 1;
    return `M${at(0, 0)}C${at(17, 0)} ${at(25, .65 + u * .3)} ${at(50, .3 + u * .38 * twist)}`
      + `S${at(82, 0)} ${at(100, 0)}`;
  }).join('');
}

// 漫游的四种曲线都在当前事件收拢。控制点依次为横坐标、纵坐标和线束展开的幅度。
// 横坐标从中心向两边量，左右独立，以免把线索画成镜像。
const left = [
  [[.19,0,0],[.26,.085,.065],[.415,.34,.21],[.765,1.1,.51],[.74,-1.02,-.43],[1.02,-.43,.3]],
  [[.17,0,0],[.26,-.045,-.09],[.405,-.25,-.18],[.75,-.72,-.45],[.77,.86,.49],[1.02,.14,-.3]],
  [[.145,0,0],[.275,.06,.065],[.425,-.035,.14],[.735,-.24,.47],[.86,-.855,-.28],[1.02,.49,.27]],
  [[.21,0,0],[.32,.018,-.07],[.42,.2,-.13],[.7,.7,-.28],[.77,.55,.35],[1.02,-.24,-.13]],
];
const right = [
  [[.19,0,0],[.26,.02,.044],[.41,.2,.16],[.74,.7,.71],[.815,-1.12,-.47],[1.02,-.25,.34]],
  [[.15,0,0],[.29,.014,.037],[.42,-.26,.135],[.69,-.83,.36],[.89,.04,-.6],[1.02,.48,.14]],
  [[.22,0,0],[.29,-.03,.054],[.41,.012,.16],[.815,.15,.35],[.715,.72,.34],[1.02,-.2,-.36]],
  [[.2,.01,0],[.28,.075,.06],[.43,-.15,-.145],[.75,-.59,-.34],[.76,-.28,-.45],[1.02,.26,-.35]],
];

export function strands(id: number, index: number, before: boolean, after: boolean, count: number) {
  const bend = Math.sin(id * 3.81 + index * .45) * .055;
  const path = (side: number, u: number) => {
    const curve = (side < 0 ? left : right)[index % left.length];
    const points = curve.map(([x, y, spread], i) => {
      const dx = x + (i === 3 ? bend * .82 : 0);
      const dy = y + u * spread + (i > 2 ? bend * 2 : 0);
      return `${round(500 + side * dx * 500)} ${round(100 - side * dy * 100)}`;
    });
    return 'M500 100C' + points.join(' ');
  };
  return Array.from({ length: count }, (_, i) => {
    const u = count === 1 ? 0 : 2 * i / (count - 1) - 1;
    return (before ? path(-1, u) : '') + (after ? path(1, u) : '');
  }).join('');
}
