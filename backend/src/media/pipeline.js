import path from 'path';
import fs from 'fs';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const derivedDir = path.join(__dirname, '..', '..', 'data', 'derived');
fs.mkdirSync(derivedDir, { recursive: true });

export async function processImageForPanel(inputPath, id) {
  const maxW = Number(process.env.PANEL_MAX_WIDTH || 1280);
  const maxH = Number(process.env.PANEL_MAX_HEIGHT || 805);
  const outName = `${id}.jpg`;
  const outPath = path.join(derivedDir, outName);
  await sharp(inputPath)
    .rotate()
    .resize({
      width: maxW,
      height: maxH,
      fit: 'inside',
      withoutEnlargement: true
    })
    .jpeg({ quality: 82, mozjpeg: true })
    .toFile(outPath);
  return `derived/${outName}`;
}
