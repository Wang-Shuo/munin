import type { Text } from '../../i18n';

export interface Pair {
  key: string;
  page: string;
  ids: number[];
  title: Text;
  summary: Text;
  /** 揭晓型对读在交互组件的答案中显示结论，避免预先透露。 */
  interactiveAnswer?: boolean;
  sources: { label: Text; url: string }[];
  // Links already available in the graphic, e.g. individual model licenses.
  inlineSources?: { label: Text; url: string }[];
}
