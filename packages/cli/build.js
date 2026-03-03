#!/usr/bin/env node

/**
 * Build pipeline for the Mockscene CLI package.
 *
 * Steps:
 * 1. Build the web app with MOCKSCENE_RELAY_PORT='' (same-origin WS fallback)
 * 2. Bundle cli/src/cli.ts → cli/dist/cli.js with esbuild
 *    (esbuild resolves @mockscene/mcp-server/* from the workspace)
 * 3. Copy web app dist → cli/static/
 */

import { execSync } from 'node:child_process';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..', '..');
const APP_DIR = path.join(ROOT, 'packages', 'app');
const CLI_DIST = path.join(__dirname, 'dist');
const STATIC_DIR = path.join(__dirname, 'static');

function run(cmd, opts = {}) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { stdio: 'inherit', ...opts });
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function clean(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true });
  }
}

// ─── Step 1: Build web app ──────────────────────────────

console.log('=== Step 1: Building web app ===');
run('pnpm --filter @mockscene/app build', {
  cwd: ROOT,
  env: { ...process.env, MOCKSCENE_RELAY_PORT: '' },
});

// ─── Step 2: Bundle with esbuild ────────────────────────

console.log('\n=== Step 2: Bundling with esbuild ===');
clean(CLI_DIST);

await build({
  entryPoints: [path.join(__dirname, 'src/cli.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  outfile: path.join(CLI_DIST, 'cli.js'),
  external: ['ws', '@modelcontextprotocol/sdk', 'zod'],
  banner: { js: '#!/usr/bin/env node' },
});

// Make the binary executable
fs.chmodSync(path.join(CLI_DIST, 'cli.js'), 0o755);
console.log('Bundled dist/cli.js');

// ─── Step 3: Copy static files ──────────────────────────

console.log('\n=== Step 3: Copying static files ===');
clean(STATIC_DIR);
const appDist = path.join(APP_DIR, 'dist');

if (!fs.existsSync(appDist)) {
  console.error(`ERROR: ${appDist} does not exist. Did the web app build succeed?`);
  process.exit(1);
}

copyDir(appDist, STATIC_DIR);
console.log(`Copied ${appDist} → ${STATIC_DIR}`);

// ─── Done ───────────────────────────────────────────────

console.log('\n=== Build complete ===');
console.log(`  Binary: ${path.join(CLI_DIST, 'cli.js')}`);
console.log(`  Static: ${STATIC_DIR}`);
