import { mkdirSync, rmSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { build } from 'esbuild';

rmSync('dist', { recursive: true, force: true });
mkdirSync('dist', { recursive: true });

await Promise.all([
  build({
    entryPoints: ['src/index.ts'],
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'esm',
    outfile: 'dist/index.mjs',
    sourcemap: false,
  }),
  build({
    entryPoints: ['src/index.ts'],
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'cjs',
    outfile: 'dist/index.cjs',
    sourcemap: false,
  }),
  build({
    entryPoints: ['src/cli.ts'],
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'esm',
    outfile: 'dist/cli.mjs',
    banner: { js: '#!/usr/bin/env node' },
    sourcemap: false,
  }),
  build({
    entryPoints: ['src/action.ts'],
    bundle: true,
    platform: 'node',
    target: 'node20',
    format: 'esm',
    outfile: 'dist/index.js',
    sourcemap: false,
  }),
]);

execSync('npx tsc --emitDeclarationOnly', { stdio: 'inherit' });
console.log('Built dist/index.mjs, dist/index.cjs, dist/cli.mjs, dist/index.js, and .d.ts');
