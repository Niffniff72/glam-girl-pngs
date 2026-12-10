import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planParts, partLabel, partName } from '../scripts/package-products.mjs';

const f = (name, mb) => ({ rel: name, bytes: mb * 1024 * 1024 });

test('everything fits in one part', () => {
  const parts = planParts([f('a', 10), f('b', 10)], 45 * 1024 * 1024);
  assert.equal(parts.length, 1);
  assert.equal(partName('retro-bundle', 0, 1), 'retro-bundle.zip');
  assert.equal(partLabel('retro-bundle', 0, 1), 'Retro Glam Mega Bundle');
});

test('splits in order without exceeding the limit', () => {
  const files = Array.from({ length: 150 }, (_, i) => f(`retro-${i + 1}.png`, 2));
  const parts = planParts(files, 45 * 1024 * 1024);
  assert.equal(parts.length, 7); // 22 files (44 MB) per part
  for (const p of parts) assert.ok(p.reduce((s, x) => s + x.bytes, 0) <= 45 * 1024 * 1024);
  assert.deepEqual(parts.flat().map((x) => x.rel), files.map((x) => x.rel)); // nothing lost or reordered
  assert.equal(partName('retro-bundle', 0, 7), 'retro-bundle-part-1-of-7.zip');
  assert.equal(partLabel('retro-bundle', 6, 7), 'Retro Glam Mega Bundle (part 7 of 7)');
});

test('an oversized file gets its own part', () => {
  const parts = planParts([f('a', 5), f('huge', 60), f('b', 5)], 45 * 1024 * 1024);
  assert.deepEqual(parts.map((p) => p.map((x) => x.rel)), [['a'], ['huge'], ['b']]);
});
