import type { APIRoute } from 'astro';
import sharp from 'sharp';

// 复用导航标志，给搜索结果和主屏幕图标留出方形纸边。
export const GET: APIRoute = async () => {
  const background = '#faf9f4';
  const png = await sharp('public/favicon.svg', { density: 288 })
    .flatten({ background })
    .resize(160, 160, { fit: 'contain', background })
    .extend({ top: 16, bottom: 16, left: 16, right: 16, background })
    .png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
