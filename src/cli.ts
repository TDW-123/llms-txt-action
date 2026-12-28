import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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
    else if (token === '--check') out['check'] = true;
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
Usage: llms-txt [--docs-dir .] [--output-dir .] [--base-url URL] [--title TEXT] [--no-full] [--check] [--json]
  --check  Exit 1 if an output is missing or stale, without writing files.`);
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
const outputs = new Map([['llms.txt', result.llmsTxt]]);
if (includeFull) outputs.set('llms-full.txt', result.llmsFullTxt);

const staleFiles: string[] = [];
if (!args['check']) mkdirSync(outputDir, { recursive: true });
for (const [name, content] of outputs) {
  const path = join(outputDir, name);
  if (args['check']) {
    if (!existsSync(path) || !readFileSync(path).equals(Buffer.from(content))) staleFiles.push(name);
  } else {
    writeFileSync(path, content, 'utf8');
  }
}
if (staleFiles.length) process.exitCode = 1;

if (args['json']) {
  console.log(
    JSON.stringify({
      documents: result.entries.length,
      estimatedTokens: result.totalTokens,
      outputDir,
      includeFull,
      ...(args['check'] ? { staleFiles } : {}),
    }, null, 2),
  );
} else if (staleFiles.length) {
  console.error(`Missing or out of date: ${staleFiles.join(', ')}`);
} else if (args['check']) {
  console.log('Documentation outputs are up to date.');
} else {
  console.log(`Generated llms.txt${includeFull ? ' and llms-full.txt' : ''} (${result.entries.length} docs, ~${result.totalTokens} tokens)`);
}
