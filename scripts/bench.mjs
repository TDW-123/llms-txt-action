import { performance } from 'node:perf_hooks';
import { generateFromFiles } from '../dist/index.mjs';

const files = Array.from({ length: 100 }, (_, i) => ({
  path: i === 0 ? 'README.md' : `docs/guide-${i}.md`,
  content: `# Guide ${i}\n\nConcise documentation entry number ${i} describing API usage and examples.\n\n## Usage\nRun \`npm test\` to verify behavior.\n`,
}));

const iterations = 100;
const start = performance.now();
for (let i = 0; i < iterations; i += 1) {
  generateFromFiles(files, { baseUrl: 'https://example.com/docs' });
}
const elapsedMs = performance.now() - start;
const totalDocs = files.length * iterations;
const docsPerSec = Math.round((totalDocs / elapsedMs) * 1000);
console.log(
  JSON.stringify({
    workload: '100 markdown files x 100 runs',
    totalDocs,
    elapsedMs: Number(elapsedMs.toFixed(2)),
    msPerRepo: Number((elapsedMs / iterations).toFixed(2)),
    docsPerSec,
  }, null, 2),
);
