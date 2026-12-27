// The website shows the reversed logos from public/brand/on-dark/ so they have no navy box behind them.
// Those copies must be the supplied SVGs with only the background rectangle taken out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

const BG_RECT = /\n?\s*<rect x="-9" y="-9" width="[\d.]+" height="[\d.]+" fill="#111827"\/>/;
const sha = s => createHash('sha256').update(s).digest('hex');
const verified = Object.fromEntries(JSON.parse(readFileSync('docs/logo-verification.json', 'utf8')).map(r => [r.file, r.sha256]));

test('supplied logo SVGs are unchanged', () => {
  for (const f of readdirSync('public/brand').filter(n => n.endsWith('.svg'))) {
    assert.equal(sha(readFileSync(`public/brand/${f}`)), verified[f], f);
  }
});

test('on-dark logos are the reversed artwork without its background', () => {
  const reversed = readdirSync('public/brand').filter(n => n.endsWith('-reversed.svg'));
  assert.deepEqual(readdirSync('public/brand/on-dark').sort(), reversed.sort());
  for (const f of reversed) {
    const original = readFileSync(`public/brand/${f}`, 'utf8');
    const copy = readFileSync(`public/brand/on-dark/${f}`, 'utf8');
    assert.equal(copy, original.replace(BG_RECT, ''), f);
    assert.doesNotMatch(copy, /<rect/, f);
  }
});

test('the site never shows a logo with a solid box behind it', () => {
  const logo = readFileSync('components/brand/Logo.tsx', 'utf8');
  assert.doesNotMatch(logo, /\/brand\/\$\{mark\.prefix\}-reversed\.svg/);
  assert.match(readFileSync('app/redesign.css', 'utf8'), /--logo-frame-bg:transparent/);
});
