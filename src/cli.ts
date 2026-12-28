import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { generateFromDirectory } from './core/generator.js';

const VERSION = '1.0.0';

function parseArgs(argv: readonly string[]): Record<string, string | boolean> {
  const out: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i] ?? '';
    if (token === '--help' || token === '-h') out['help'] = true;
    else if (token === '--version' || token === '-v') out['version'] = true;
    else if (token === '--no-full') out['noFull'] = true;
    else if (token === '--json') out['json'] = true;
    else if (token.startsWith('--') && argv[i + 1] !== undefined) {
      out[token.slice(2)] = argv[i + 1] ?? '';
      i += 1;
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
if (args['help']) {
  console.log(`llms-txt v${VERSION}
Usage: llms-txt [--docs-dir .] [--output-dir .] [--base-url URL] [--title TEXT] [--no-full] [--json]`);
  process.exit(0);
}
if (args['version']) {
  console.log(VERSION);
  process.exit(0);
}

const docsDir = typeof args['docs-dir'] === 'string' ? args['docs-dir'] : '.';
const outputDir = typeof args['output-dir'] === 'string' ? args['output-dir'] : '.';
const baseUrl = typeof args['base-url'] === 'string' ? args['base-url'] : undefined;
const title = typeof args['title'] === 'string' ? args['title'] : undefined;
const includeFull = !args['noFull'];

const result = generateFromDirectory({ docsDir, baseUrl, title, includeFull });
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, 'llms.txt'), result.llmsTxt, 'utf8');
if (includeFull) writeFileSync(join(outputDir, 'llms-full.txt'), result.llmsFullTxt, 'utf8');

if (args['json']) {
  console.log(
    JSON.stringify({
      documents: result.entries.length,
      estimatedTokens: result.totalTokens,
      outputDir,
      includeFull,
    }, null, 2),
  );
} else {
  console.log(`Generated llms.txt${includeFull ? ' and llms-full.txt' : ''} (${result.entries.length} docs, ~${result.totalTokens} tokens)`);
}
