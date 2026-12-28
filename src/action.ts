import { appendFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { generateFromDirectory } from './core/generator.js';

function getInput(name: string, fallback: string): string {
  const key = `INPUT_${name.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`;
  const value = process.env[key];
  return value !== undefined && value.trim() !== '' ? value.trim() : fallback;
}

function setOutput(name: string, value: string): void {
  const outFile = process.env['GITHUB_OUTPUT'];
  if (outFile) {
    appendFileSync(outFile, `${name}=${value}\n`, 'utf8');
  }
}

function run(): void {
  const docsDir = getInput('docs-dir', '.');
  const outputDir = getInput('output-dir', '.');
  const baseUrl = getInput('base-url', '');
  const title = getInput('title', '');
  const description = getInput('description', '');
  const includeFull = getInput('include-full', 'true').toLowerCase() !== 'false';
  const ignoreRaw = getInput('ignore', 'node_modules,dist,.git,coverage');
  const ignore = ignoreRaw.split(',').map((s) => s.trim()).filter(Boolean);

  const result = generateFromDirectory({
    docsDir,
    baseUrl: baseUrl || undefined,
    title: title || undefined,
    description: description || undefined,
    includeFull,
    ignore,
  });

  mkdirSync(outputDir, { recursive: true });
  const llmsTxtPath = join(outputDir, 'llms.txt');
  writeFileSync(llmsTxtPath, result.llmsTxt, 'utf8');

  let llmsFullPath = '';
  if (includeFull) {
    llmsFullPath = join(outputDir, 'llms-full.txt');
    writeFileSync(llmsFullPath, result.llmsFullTxt, 'utf8');
  }

  setOutput('llms-txt-path', llmsTxtPath);
  setOutput('llms-full-path', llmsFullPath);
  setOutput('document-count', String(result.entries.length));
  setOutput('estimated-tokens', String(result.totalTokens));

  const summaryFile = process.env['GITHUB_STEP_SUMMARY'];
  if (summaryFile) {
    const md = [
      '### llms-txt-action summary',
      `- Indexed documents: **${result.entries.length}**`,
      `- Estimated tokens: **${result.totalTokens.toLocaleString('en-US')}**`,
      `- Generated: \`${llmsTxtPath}\`${llmsFullPath ? `, \`${llmsFullPath}\`` : ''}`,
      '',
    ].join('\n');
    appendFileSync(summaryFile, md, 'utf8');
  }

  console.log(`Generated ${llmsTxtPath} (${result.entries.length} docs, ~${result.totalTokens} tokens).`);
}

try {
  run();
} catch (error) {
  console.error(`::error::llms-txt-action failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
