import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const require = createRequire(import.meta.url);
let fonts;

async function loadFonts() {
  if (fonts) return fonts;
  const file = (w) => readFile(require.resolve(`@fontsource/inter/files/inter-latin-${w}-normal.woff`));
  const [r, m, s] = await Promise.all([file(400), file(500), file(600)]);
  fonts = [
    { name: 'Inter', data: r, weight: 400, style: 'normal' },
    { name: 'Inter', data: m, weight: 500, style: 'normal' },
    { name: 'Inter', data: s, weight: 600, style: 'normal' },
  ];
  return fonts;
}

/** Render a template result ({width, height, node}) to a PNG buffer at the given pixel scale. */
export async function toPng({ width, height, node }, scale = 1) {
  const svg = await satori(node, { width, height, fonts: await loadFonts() });
  return new Resvg(svg, { fitTo: { mode: 'width', value: Math.round(width * scale) }, font: { loadSystemFonts: false } }).render().asPng();
}
