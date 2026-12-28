import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import test from 'node:test';
import { generateFromDirectory, generateFromFiles } from '../dist/index.mjs';

const require = createRequire(import.meta.url);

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
