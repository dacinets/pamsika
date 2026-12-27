// Makes transparent-background copies of the "reversed" (white-on-navy) logos for use on the website.
// The supplied SVGs in public/brand/ stay untouched (checksums in docs/logo-verification.json).
// Each copy is the original file with only its first full-size navy background <rect> removed,
// so the artwork paths and colours are byte-for-byte the same. Run: node tools/brand/transparent-logos.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
const src = 'public/brand', out = 'public/brand/on-dark';
export const BG_RECT = /\n?\s*<rect x="-9" y="-9" width="[\d.]+" height="[\d.]+" fill="#111827"\/>/;
mkdirSync(out, { recursive: true });
for (const f of readdirSync(src).filter(n => n.endsWith('-reversed.svg'))) {
  const svg = readFileSync(join(src, f), 'utf8');
  if (!BG_RECT.test(svg)) throw new Error(`No background rect in ${f}`);
  writeFileSync(join(out, f), svg.replace(BG_RECT, ''));
  console.log('wrote', join(out, f));
}
