import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { storyArt, storyWidths } from '../../../lib/story-images';

export function getStaticPaths() {
  return storyArt.flatMap(name => storyWidths.map(width => ({
    params: { file: `${name}-${width}` },
    props: { name, width },
  })));
}

export const GET: APIRoute<{ name: string; width: number }> = async ({ props: { name, width } }) => {
  const webp = await sharp(`public/images/stories/${name}.webp`).resize(width).webp({ quality: 83 }).toBuffer();
  return new Response(new Uint8Array(webp), { headers: { 'Content-Type': 'image/webp' } });
};
