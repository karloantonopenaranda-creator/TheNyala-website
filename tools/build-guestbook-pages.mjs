// Builds the guest book's pages (assets/guestbook/) from real scans of an old journal: blank ruled pages of the
// "Minutes of the Union County Medical Society" (Monroe, North Carolina, from 1902), public domain, contributed to
// Wikimedia Commons by Union County Public Library through the Digital Public Library of America. The 960px
// renditions are kept in assets/guestbook/source/ with their provenance.
// For each scan:
//   - the page is cut from the scanner bed: the aged paper is warm and the bed is neutral grey, so the paper's opacity
//     follows its warmth (red minus blue), which keeps the page's true outline, worn corners included, with a soft
//     edge. The gutter side is cut straight (the binding hides it).
//   - page-<n>-recto.webp is the page as scanned (gutter on the left, worn edge on the right), for right-hand pages;
//     page-<n>-verso.webp is its mirror image, for left-hand pages.
//   - the printed blue rules are found (rows where the page is bluest) so the writing can sit on them: their first
//     position and spacing, as fractions of the page's height, go to pages.json (an unruled leaf is marked so).
// From the first scan, the strip of stacked page edges beside the page becomes stack-edge.webp (and its mirror), the
// edges of the leaves beneath shown along the sides of the book block.
// Usage (from the project folder, with sharp available): node tools/build-guestbook-pages.mjs
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'assets', 'guestbook', 'source');
const out = join(root, 'assets', 'guestbook');
await mkdir(out, { recursive: true });

// each scan: its page's box on the scan (left edge just past the strip of stacked edges, or the gutter's shadow),
// measured from the scan's warmth and light profiles, all the same size so every page has the journal's proportions;
// and, for the first, the box of that strip. Page 206 is an unruled leaf (it opens the guest book, as a flyleaf);
// its left side curves down into the binding, so its gutter is cut straight further in.
const SCANS = [
  { n: 205, file: 'journal-page-205.jpg', page: { left: 42, top: 14, width: 874, height: 1141 }, stack: { left: 6, top: 14, width: 36, height: 1141 } },
  { n: 203, file: 'journal-page-203.jpg', page: { left: 58, top: 4, width: 874, height: 1141 } },
  { n: 206, file: 'journal-page-206.jpg', page: { left: 80, top: 14, width: 874, height: 1141 }, ruled: false, gutter: 48 },
];
const extra = JSON.parse(await import('node:fs').then(fs => fs.promises.readFile(join(src, 'scans.json'), 'utf8')).catch(() => '[]'));
SCANS.push(...extra);

const provenance = (file, text) => writeFile(`${file}.json`, JSON.stringify({ prompt: text, createdAt: new Date().toISOString() }, null, 2) + '\n');
const ORIGIN = 'a blank ruled page of the "Minutes of the Union County Medical Society" (Monroe, N.C., from 1902), public domain, contributed to Wikimedia Commons by Union County Public Library via the Digital Public Library of America';
const smooth = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

const pages = [];
for (const scan of SCANS) {
  const { data, info } = await sharp(join(src, scan.file)).extract(scan.page).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const alpha = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 3;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const warm = smooth(8, 26, r - b) * smooth(70, 120, (r + g + b) / 3); // paper: warm and not dark
    const gutter = x < (scan.gutter || 24) && ((r + g + b) / 3 > 110 || r - b > 20) ? 1 : 0; // the gutter side is cut straight (paper, in light or shadow; never the scanner bed)
    alpha[y * w + x] = Math.max(warm, gutter);
  }
  // inside the page's outline everything is paper, ink specks and paler patches too: a pixel is solid when it lies
  // within the paper's extent along both its row and its column (so the worn outline keeps its soft edge)
  const rowL = new Int32Array(h).fill(w), rowR = new Int32Array(h).fill(-1), colT = new Int32Array(w).fill(h), colB = new Int32Array(w).fill(-1);
  for (let y = 0; y < h; y++) for (let x = 0, run = 0; x < w; x++) {
    run = alpha[y * w + x] > .5 ? run + 1 : 0;
    if (run >= 3) { rowL[y] = Math.min(rowL[y], x - 2); rowR[y] = x; }
  }
  for (let x = 0; x < w; x++) for (let y = 0, run = 0; y < h; y++) {
    run = alpha[y * w + x] > .5 ? run + 1 : 0;
    if (run >= 3) { colT[x] = Math.min(colT[x], y - 2); colB[x] = y; }
  }
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 3, o = (y * w + x) * 4;
    const inside = x > rowL[y] && x < rowR[y] && y > colT[x] && y < colB[x];
    rgba[o] = data[i]; rgba[o + 1] = data[i + 1]; rgba[o + 2] = data[i + 2];
    rgba[o + 3] = Math.round(255 * (inside ? 1 : alpha[y * w + x]));
  }
  // the printed rules: rows where the paper is bluest, away from the edges
  const blue = [];
  for (let y = 0; y < h; y++) { let s = 0; for (let x = Math.round(w * .25); x < Math.round(w * .9); x++) { const i = (y * w + x) * 3; s += data[i + 2] - (data[i] + data[i + 1]) / 2; } blue.push(s / (w * .65)); }
  const peaks = []; // a faint rule can peak twice a pixel or two apart: keep the stronger
  const lift = y => blue[y] - (blue[y - 6] + blue[y + 6]) / 2;
  for (let y = 40; y < h - 6; y++) if (blue[y] > blue[y - 1] && blue[y] >= blue[y + 1] && lift(y) > 4) {
    if (peaks.length && y - peaks.at(-1) < 12) { if (lift(y) > lift(peaks.at(-1))) peaks[peaks.length - 1] = y; } else peaks.push(y);
  }
  const gaps = peaks.slice(1).map((y, k) => y - peaks[k]).sort((a, b) => a - b);
  const step = gaps[Math.floor(gaps.length / 2)]; // the usual spacing
  const first = peaks[0], last = peaks.at(-1);
  const recto = join(out, `page-${scan.n}-recto.webp`), verso = join(out, `page-${scan.n}-verso.webp`);
  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 84, alphaQuality: 90 }).toFile(recto);
  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).flop().webp({ quality: 84, alphaQuality: 90 }).toFile(verso);
  for (const [file, side] of [[recto, 'as scanned (gutter left)'], [verso, 'mirrored, for left-hand pages (gutter right)']])
    await provenance(file, `Origin: ${ORIGIN.replace('a blank ruled page', scan.ruled === false ? 'a blank unruled leaf' : 'a blank ruled page')}, page ${scan.n} (assets/guestbook/source/${scan.file}). By tools/build-guestbook-pages.mjs: the page cut from the scanner bed (its ${scan.page.width}x${scan.page.height} box), its opacity following the paper's warmth so its worn outline is kept; ${side}. Not generated by an image model.`);
  pages.push(scan.ruled === false
    ? { n: scan.n, aspect: +(w / h).toFixed(4), ruled: false }
    : { n: scan.n, aspect: +(w / h).toFixed(4), firstRule: +(first / h).toFixed(4), ruleStep: +(step / h).toFixed(5), lastRule: +(last / h).toFixed(4), rules: peaks.length });

  if (scan.stack) { // the strip of stacked page edges beside the first scan
    const { data: s, info: si } = await sharp(join(src, scan.file)).extract(scan.stack).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const sa = Buffer.alloc(si.width * si.height * 4);
    for (let k = 0; k < si.width * si.height; k++) {
      const [r, g, b] = [s[k * 3], s[k * 3 + 1], s[k * 3 + 2]];
      sa[k * 4] = r; sa[k * 4 + 1] = g; sa[k * 4 + 2] = b;
      sa[k * 4 + 3] = Math.round(255 * smooth(5, 18, r - b)); // the leaves' edges and the gaps between them are warm; the scanner bed is grey
    }
    const left = join(out, 'stack-edge-left.webp'), right = join(out, 'stack-edge-right.webp');
    await sharp(sa, { raw: { width: si.width, height: si.height, channels: 4 } }).webp({ quality: 86, alphaQuality: 90 }).toFile(left);
    await sharp(sa, { raw: { width: si.width, height: si.height, channels: 4 } }).flop().webp({ quality: 86, alphaQuality: 90 }).toFile(right);
    for (const [file, side] of [[left, 'as scanned'], [right, 'mirrored']])
      await provenance(file, `Origin: ${ORIGIN}, page ${scan.n}: the strip of stacked page edges beside the page (${scan.stack.width}x${scan.stack.height} at ${scan.stack.left},${scan.stack.top}), cut from the scanner bed by tools/build-guestbook-pages.mjs; ${side}. Not generated by an image model.`);
  }
}
await writeFile(join(out, 'pages.json'), JSON.stringify(pages, null, 2) + '\n');
console.log(JSON.stringify(pages));
