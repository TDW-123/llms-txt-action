import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import test from 'node:test';
import { generateFromDirectory, generateFromFiles } from '../dist/index.mjs';

const require = createRequire(import.meta.url);

test('CLI --check reports missing and stale outputs without writing them', (t) => {
  const docs = mkdtempSync(join(tmpdir(), 'llms-check-'));
  t.after(() => rmSync(docs, { recursive: true, force: true }));
  writeFileSync(join(docs, 'README.md'), '# Demo\n\nA guide.\n');
  const out = join(docs, 'generated');
  const index = join(out, 'llms.txt');
  const full = join(out, 'llms-full.txt');
  const run = (...flags) => spawnSync(process.execPath, [
    'dist/cli.mjs', ...flags, '--docs-dir', docs, '--output-dir', out, '--base-url', 'https://example.org',
  ], { encoding: 'utf8' });

  const missing = run('--check');
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /llms\.txt/);
  assert.match(missing.stderr, /llms-full\.txt/);
  assert.equal(existsSync(out), false);

  assert.equal(run().status, 0);
  assert.equal(run('--check').status, 0);
  writeFileSync(full, 'outdated full text');
  const stale = run('--check', '--json');
  assert.equal(stale.status, 1);
  assert.deepEqual(JSON.parse(stale.stdout).staleFiles, ['llms-full.txt']);
  assert.equal(run('--check', '--no-full').status, 0);
  assert.equal(readFileSync(full, 'utf8'), 'outdated full text');

  writeFileSync(index, 'outdated index');
  const indexOnly = run('--no-full', '--check');
  assert.equal(indexOnly.status, 1);
  assert.match(indexOnly.stderr, /llms\.txt/);
  assert.doesNotMatch(indexOnly.stderr, /llms-full\.txt/);
  assert.equal(readFileSync(index, 'utf8'), 'outdated index');
});

test('generates spec-compliant llms.txt and llms-full.txt from virtual files', () => {
  const res = generateFromFiles(
    [
      { path: 'README.md', content: '# My API\n\nFast developer toolkit.\n\n## Install\n`npm i my-api`' },
      {
        path: 'docs/auth.md',
        content: '---\ntitle: Authentication\ndescription: API key setup guide.\n---\n# Auth\nPass tokens cleanly.',
      },
      {
        path: 'openapi.json',
        content: JSON.stringify({
          info: { title: 'My HTTP API', description: 'Public REST API' },
          paths: { '/users': { get: { summary: 'List users' } } },
        }),
      },
      {
        path: 'package.json',
        content: JSON.stringify({ name: 'my-api', version: '2.0.0', description: 'CLI toolkit', scripts: { test: 'node --test' } }),
      },
    ],
    { baseUrl: 'https://github.com/TDW-123/my-api/blob/main' },
  );

  assert.equal(res.entries.length, 4);
  assert.match(res.llmsTxt, /^# My API\n\n> Fast developer toolkit\./);
  assert.match(res.llmsTxt, /\[Authentication\]\(https:\/\/github\.com\/TDW-123\/my-api\/blob\/main\/docs\/auth\.md\): API key setup guide\./);
  assert.match(res.llmsTxt, /## API Reference/);
  assert.match(res.llmsFullTxt, /GET \/users/);
  assert.ok(res.totalTokens > 0);
});

test('supports CommonJS import and CLI execution on disk', () => {
  const cjs = require('../dist/index.cjs');
  assert.equal(typeof cjs.generateFromFiles, 'function');

  const tmp = join(process.cwd(), '.tmp-test-llms');
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(join(tmp, 'docs'), { recursive: true });
  try {
    writeFileSync(join(tmp, 'README.md'), '# Demo\n\nDemo project.\n');
    writeFileSync(join(tmp, 'docs', 'guide.md'), '# Guide\n\nHow to run.');
    const direct = generateFromDirectory({ docsDir: tmp, includeFull: false });
    assert.equal(direct.entries.length, 2);
    assert.equal(direct.llmsFullTxt, '');

    const out = execFileSync(process.execPath, ['dist/cli.mjs', '--docs-dir', tmp, '--output-dir', tmp, '--json'], { encoding: 'utf8' });
    const parsed = JSON.parse(out);
    assert.equal(parsed.documents, 2);
    assert.equal(existsSync(join(tmp, 'llms.txt')), true);
    assert.equal(existsSync(join(tmp, 'llms-full.txt')), true);
    assert.match(readFileSync(join(tmp, 'llms.txt'), 'utf8'), /# Demo/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
