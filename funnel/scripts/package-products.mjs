#!/usr/bin/env node
// Zips each product folder in funnel/products/ and uploads the zips to the
// private Supabase storage bucket, then records them in the product_files table.
//
//   npm run package                 # zip + upload every product folder
//   npm run package -- retro-bundle # just one product
//   npm run package -- --dry-run    # zip locally into dist-zips/, upload nothing
//
// Big bundles are split into several "part X of Y" zips, because Supabase's free
// plan won't accept a single upload over 50 MB (and smaller parts download more
// reliably on phones). Reads SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY from
// .env.local or the environment. Never prints the key.

import { createWriteStream, existsSync, readFileSync } from 'node:fs';
import { mkdir, readdir, readFile, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Keep in sync with lib/products.ts
export const PRODUCT_NAMES = {
  'free-3pack': 'Free Retro 3-Pack',
  'retro-bundle': 'Retro Glam Mega Bundle',
  'commercial-license': 'Extended Commercial License',
  'retro-addon': 'Retro Backgrounds & Patterns Add-On',
};

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PRODUCTS_DIR = path.join(ROOT, 'products');
const OUT_DIR = path.join(ROOT, 'dist-zips');
const MAX_PART_BYTES = Number(process.env.MAX_PART_MB || 45) * 1024 * 1024;

/**
 * Splits files into parts no bigger than maxBytes, keeping the original order so
 * related designs stay together. A single file bigger than the limit gets its
 * own part (and the upload will tell you if it's too big for your plan).
 */
export function planParts(files, maxBytes = MAX_PART_BYTES) {
  const parts = [];
  let current = [];
  let size = 0;
  for (const f of files) {
    if (current.length > 0 && size + f.bytes > maxBytes) {
      parts.push(current);
      current = [];
      size = 0;
    }
    current.push(f);
    size += f.bytes;
  }
  if (current.length > 0) parts.push(current);
  return parts;
}

export function partName(productId, index, total) {
  return total === 1 ? `${productId}.zip` : `${productId}-part-${index + 1}-of-${total}.zip`;
}

export function partLabel(productId, index, total) {
  const name = PRODUCT_NAMES[productId] ?? productId;
  return total === 1 ? name : `${name} (part ${index + 1} of ${total})`;
}

async function listFiles(dir, base = dir) {
  const out = [];
  const entries = (await readdir(dir, { withFileTypes: true })).sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true }),
  );
  for (const e of entries) {
    if (e.name.startsWith('.') || e.name === 'Thumbs.db') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await listFiles(full, base)));
    else if (e.isFile()) out.push({ full, rel: path.relative(base, full), bytes: (await stat(full)).size });
  }
  return out;
}

async function zipPart(files, folderName, outFile) {
  const { default: archiver } = await import('archiver');
  await new Promise((resolve, reject) => {
    const output = createWriteStream(outFile);
    // PNGs are already compressed, so "store" is just as small and much faster.
    const archive = archiver('zip', { store: true });
    output.on('close', resolve);
    archive.on('error', reject);
    archive.pipe(output);
    for (const f of files) archive.file(f.full, { name: path.posix.join(folderName, f.rel.split(path.sep).join('/')) });
    archive.finalize();
  });
  return (await stat(outFile)).size;
}

function loadEnvFile() {
  for (const name of ['.env.local', '.env']) {
    const file = path.join(ROOT, name);
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const only = args.filter((a) => !a.startsWith('--'));

  if (!existsSync(PRODUCTS_DIR)) throw new Error(`No products/ folder. See products/README.md.`);
  const folders = (await readdir(PRODUCTS_DIR, { withFileTypes: true }))
    .filter((e) => e.isDirectory() && e.name in PRODUCT_NAMES && (only.length === 0 || only.includes(e.name)))
    .map((e) => e.name);
  if (folders.length === 0) throw new Error(`No product folders found. Expected: ${Object.keys(PRODUCT_NAMES).join(', ')}`);

  let supabase = null;
  const bucket = process.env.SUPABASE_BUCKET || 'products';
  if (!dryRun) {
    loadEnvFile();
    if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in funnel/.env.local (or use --dry-run).');
    }
    const { createClient } = await import('@supabase/supabase-js');
    supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    });
  }

  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  for (const productId of folders) {
    const files = await listFiles(path.join(PRODUCTS_DIR, productId));
    if (files.length === 0) {
      console.log(`- ${productId}: folder is empty, skipped`);
      continue;
    }
    const parts = planParts(files);
    console.log(`- ${productId}: ${files.length} files -> ${parts.length} zip(s)`);

    const rows = [];
    for (let i = 0; i < parts.length; i++) {
      const name = partName(productId, i, parts.length);
      const outFile = path.join(OUT_DIR, name);
      const bytes = await zipPart(parts[i], PRODUCT_NAMES[productId], outFile);
      console.log(`    ${name}  ${(bytes / 1e6).toFixed(1)} MB`);
      rows.push({ product_id: productId, path: `${productId}/${name}`, label: partLabel(productId, i, parts.length), bytes, sort: i });

      if (supabase) {
        const { error } = await supabase.storage
          .from(bucket)
          .upload(`${productId}/${name}`, await readFile(outFile), { upsert: true, contentType: 'application/zip' });
        if (error) throw new Error(`Upload of ${name} failed: ${error.message}`);
      }
    }

    if (supabase) {
      // Replace this product's file list, and delete zips from an older, differently split run.
      const { data: old } = await supabase.from('product_files').select('path').eq('product_id', productId);
      const keep = new Set(rows.map((r) => r.path));
      const stale = (old ?? []).map((r) => r.path).filter((p) => !keep.has(p));
      if (stale.length) await supabase.storage.from(bucket).remove(stale);
      const { error: delErr } = await supabase.from('product_files').delete().eq('product_id', productId);
      if (delErr) throw delErr;
      const { error: insErr } = await supabase.from('product_files').insert(rows);
      if (insErr) throw insErr;
      console.log(`    uploaded to bucket "${bucket}" ✔`);
    }
  }
  console.log(dryRun ? `\nDry run: zips are in ${OUT_DIR}` : '\nAll products packaged and uploaded.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`\n✖ ${e.message}`);
    process.exit(1);
  });
}

