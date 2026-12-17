import { basePath, langOf } from '../i18n';

/** 路径与 /share/[...card].png.ts 及文章的 ImageObject 共用。 */
export function shareImageKey(pathname: string) {
  const key = basePath(pathname).replace(/^\/|\/$/g, '') || 'home';
  return `${langOf(pathname)}/${key}`;
}

export function shareImagePath(pathname: string) {
  return `/share/${shareImageKey(pathname)}.png`;
}
