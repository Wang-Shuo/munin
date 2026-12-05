// 年轮每一圈配一张照片：只用开放许可、记录当年真实事件的图片，署名统一列在页脚。
// 文件放在 public/images/，来源与许可记录在 scripts/image-credits.json。
// 图注与署名各写中英两份，页面用 photosIn(lang) 取对应语言的版本。
import type { Lang } from '../i18n';

/** 署名：显示在页脚 */
export interface Credit {
  credit: string;
  source: string;
}

export interface Photo {
  /** 对应年轮的第几年（eras.yaml 的 no） */
  era: number;
  src: string;
  width: number;
  height: number;
  /** 图注：这张照片是什么、什么时候 */
  caption: string;
  captionEn: string;
  /** 页脚署名：作者 · 许可 */
  credit: string;
  creditEn: string;
  /** 来源页面 */
  source: string;
  /** 可选：同一事件的一小段无声视频，图片作封面 */
  video?: string;
}

export const PHOTOS: Photo[] = [
  {
    era: 1,
    src: '/images/ring-1.jpg',
    width: 1600,
    height: 1066,
    caption: '2023 年 5 月 24 日，英国首相苏纳克在唐宁街 10 号会见 Sam Altman、Demis Hassabis 与 Dario Amodei。',
    captionEn: 'May 24, 2023: UK Prime Minister Rishi Sunak meets Sam Altman, Demis Hassabis and Dario Amodei at 10 Downing Street.',
    credit: '第一年：Simon Walker / No 10 Downing Street，CC BY 2.0',
    creditEn: 'Year 1: Simon Walker / No 10 Downing Street, CC BY 2.0',
    source: 'https://commons.wikimedia.org/wiki/File:The_Prime_Minister_meets_with_AI_developers.jpg',
  },
  {
    era: 2,
    src: '/images/ring-2.jpg',
    width: 1600,
    height: 1066,
    caption: '2024 年 5 月 13 日，黄仁勋在加州圣克拉拉与欧盟外交与安全政策高级代表博雷利交谈。',
    captionEn: 'May 13, 2024: Jensen Huang talks with Josep Borrell, the EU’s High Representative for Foreign Affairs and Security Policy, in Santa Clara, California.',
    credit: '第二年：Peter Dasilva / European Union，CC BY 4.0',
    creditEn: 'Year 2: Peter Dasilva / European Union, CC BY 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:Josep_Borrell_with_NVIDIA_CEO_and_founder_Jensen_Huang_(2024).jpg',
  },
  {
    era: 3,
    src: '/images/ring-3.jpg',
    width: 1920,
    height: 1080,
    caption: '2025 年 1 月 21 日，白宫罗斯福厅：埃里森发言，特朗普、孙正义与 Sam Altman 在旁，宣布“星际之门”AI 基础设施计划。',
    captionEn: 'January 21, 2025, the White House Roosevelt Room: Larry Ellison speaks, with Donald Trump, Masayoshi Son and Sam Altman beside him, announcing the Stargate AI infrastructure project.',
    credit: '第三年：白宫官方视频截取，公有领域',
    creditEn: 'Year 3: still from official White House video, public domain',
    source: 'https://commons.wikimedia.org/wiki/File:President_Trump_Gives_Remarks_Regarding_U.S._Infrastructure_Investment_(HD).webm',
    video: '/images/clip.mp4',
  },
  {
    era: 4,
    src: '/images/ring-4.jpg',
    width: 1600,
    height: 1200,
    caption: '2026 年 10 月 8 日，华盛顿特区白宫科技与科学峰会上，马斯克、黄仁勋与谢尔盖·布林获颁美国国家科学奖章。',
    captionEn: 'October 8, 2026: Elon Musk, Jensen Huang and Sergey Brin wearing the National Medal of Science at a White House tech and science summit in Washington, D.C.',
    credit: '第四年：Daniel Torok / 白宫官方照片，公有领域',
    creditEn: 'Year 4: Daniel Torok / The White House, public domain',
    source: 'https://commons.wikimedia.org/wiki/File:P20261008DT-1072_(55585483551).jpg',
  },
];

export const photosIn = (lang: Lang): Photo[] =>
  lang === 'en' ? PHOTOS.map((p) => ({ ...p, caption: p.captionEn, credit: p.creditEn })) : PHOTOS;

/** 年轮编号在数据里是补零的字符串 */
export const photoOfEra = (no: number | string, lang: Lang = 'zh') => photosIn(lang).find((p) => p.era === Number(no));
