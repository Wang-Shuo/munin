// 年轮每一圈配一张照片：只用开放许可、记录当年真实事件的图片，署名统一列在页脚。
// 文件放在 public/images/，来源与许可由 taste-skill 的 assets.mjs 下载时记录。
// 图注与署名各写中英两份，页面用 photosIn(lang) / portraitsIn(lang) 取对应语言的版本。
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
    credit: '第二年：Peter Dasilva，CC BY 4.0',
    creditEn: 'Year 2: Peter Dasilva, CC BY 4.0',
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
    height: 1066,
    caption: '2026 年 3 月 14 日，奥斯汀 SXSW 大会上的论坛“人形机器人开始打卡上班”。',
    captionEn: 'March 14, 2026: the panel “Humanoid Robots Are Clocking In” at SXSW in Austin.',
    credit: '第四年：Spencer Najera，CC BY-SA 4.0',
    creditEn: 'Year 4: Spencer Najera, CC BY-SA 4.0',
    source: 'https://commons.wikimedia.org/wiki/File:1_Saturday_March_14th_2026_SXSW_Hilton_-_Humanoid_Robots_Are_Clocking_In.jpg',
  },
];

export const photosIn = (lang: Lang): Photo[] =>
  lang === 'en' ? PHOTOS.map((p) => ({ ...p, caption: p.captionEn, credit: p.creditEn })) : PHOTOS;

/** 年轮编号在数据里是补零的字符串 */
export const photoOfEra = (no: number | string, lang: Lang = 'zh') => photosIn(lang).find((p) => p.era === Number(no));

/** 预测记分板：说话人的照片，键是 predictions.yaml 里的 who */
export interface Portrait {
  who: string;
  src: string;
  /** 方形裁切时脸的位置 */
  position: string;
  credit: string;
  creditEn: string;
  source: string;
}

// 杨植麟、梁文锋没有找到开放许可的照片，只显示印章
export const PORTRAITS: Portrait[] = [
  { who: 'Sam Altman', src: '/images/portrait-altman.jpg', position: '50% 30%', credit: 'Sam Altman：Steve Jurvetson，CC BY 2.0', creditEn: 'Sam Altman: Steve Jurvetson, CC BY 2.0', source: 'https://commons.wikimedia.org/wiki/File:Sam_Altman_speaking_at_TED_(cropped).jpg' },
  { who: 'Geoffrey Hinton', src: '/images/portrait-hinton.jpg', position: '50% 40%', credit: 'Geoffrey Hinton：Arthur Petron，CC BY-SA 4.0', creditEn: 'Geoffrey Hinton: Arthur Petron, CC BY-SA 4.0', source: 'https://commons.wikimedia.org/wiki/File:Geoffrey_E._Hinton,_2024_Nobel_Prize_Laureate_in_Physics_(cropped1).jpg' },
  { who: 'Dario Amodei', src: '/images/portrait-amodei.jpg', position: '50% 0%', credit: 'Dario Amodei：Simon Walker / No 10 Downing Street，CC BY 2.0', creditEn: 'Dario Amodei: Simon Walker / No 10 Downing Street, CC BY 2.0', source: 'https://commons.wikimedia.org/wiki/File:Dario_Amodei_in_2023_(cropped).jpg' },
  { who: 'Elon Musk', src: '/images/portrait-musk.jpg', position: '50% 0%', credit: 'Elon Musk：U.S. Air Force / Trevor Cokley，公有领域', creditEn: 'Elon Musk: U.S. Air Force / Trevor Cokley, public domain', source: 'https://commons.wikimedia.org/wiki/File:Elon_Musk_Colorado_2022_(cropped2).jpg' },
  { who: 'Bill Gates', src: '/images/portrait-gates.jpg', position: '50% 10%', credit: 'Bill Gates：European Commission / Jennifer Jacquemart，CC BY 4.0', creditEn: 'Bill Gates: European Commission / Jennifer Jacquemart, CC BY 4.0', source: 'https://commons.wikimedia.org/wiki/File:Bill_Gates_-_2023_-_P062021-203496_(cropped).jpg' },
  { who: 'Andrej Karpathy', src: '/images/portrait-karpathy.jpg', position: '47% 0%', credit: 'Andrej Karpathy：Gladwin Analytics，CC BY 3.0', creditEn: 'Andrej Karpathy: Gladwin Analytics, CC BY 3.0', source: 'https://commons.wikimedia.org/wiki/File:Andrej_Karpathy,_OpenAI.png' },
  { who: 'Jensen Huang 黄仁勋', src: '/images/portrait-huang.jpg', position: '50% 5%', credit: '黄仁勋：Peter Dasilva，CC BY 4.0', creditEn: 'Jensen Huang: Peter Dasilva, CC BY 4.0', source: 'https://commons.wikimedia.org/wiki/File:Jensen_Huang_(cropped)_(2024).jpg' },
  { who: 'Yann LeCun', src: '/images/portrait-lecun.jpg', position: '50% 50%', credit: 'Yann LeCun：École polytechnique，CC BY-SA 2.0', creditEn: 'Yann LeCun: École polytechnique, CC BY-SA 2.0', source: 'https://commons.wikimedia.org/wiki/File:Yann_LeCun_-_2025_(cropped).jpg' },
  { who: '李彦宏', src: '/images/portrait-robin-li.jpg', position: '50% 0%', credit: '李彦宏：中国新闻社，CC BY 3.0', creditEn: 'Robin Li: China News Service, CC BY 3.0', source: 'https://commons.wikimedia.org/wiki/File:Robin_Li_(2020).png' },
  { who: '周鸿祎', src: '/images/portrait-zhou-hongyi.jpg', position: '50% 0%', credit: '周鸿祎：中国新闻社，CC BY 4.0', creditEn: 'Zhou Hongyi: China News Service, CC BY 4.0', source: 'https://commons.wikimedia.org/wiki/File:Zhou_Hongyi-20250304.png' },
];

export const portraitsIn = (lang: Lang): Portrait[] => (lang === 'en' ? PORTRAITS.map((p) => ({ ...p, credit: p.creditEn })) : PORTRAITS);

/** who 用 predictions.yaml 里的原文（英文版是 Prediction.speaker） */
export const portraitOf = (who: string, lang: Lang = 'zh') => portraitsIn(lang).find((p) => p.who === who);
