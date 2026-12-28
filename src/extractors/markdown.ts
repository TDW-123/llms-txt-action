import { basename, dirname } from 'node:path';
import { estimateTokens } from '../core/tokens.js';
import type { DocExtractor } from './types.js';

function parseFrontmatter(content: string): { meta: Record<string, string>; body: string } {
  if (!content.startsWith('---\n') && !content.startsWith('---\r\n')) {
    return { meta: {}, body: content };
  }
  const normalized = content.replace(/\r\n/g, '\n');
  const endIdx = normalized.indexOf('\n---\n', 4);
  if (endIdx === -1) return { meta: {}, body: content };
  const raw = normalized.slice(4, endIdx);
  const meta: Record<string, string> = {};
  for (const line of raw.split('\n')) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim().replace(/^["']|["']$/g, '');
    if (key && val) meta[key] = val;
  }
  return { meta, body: normalized.slice(endIdx + 5).trim() };
}

function firstHeading(body: string): string | undefined {
  for (const line of body.split('\n')) {
    const match = /^#\s+(.+)$/.exec(line.trim());
    if (match?.[1]) return match[1].replace(/\s+#*$/, '').trim();
  }
  return undefined;
}

function firstParagraph(body: string): string {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const chunks: string[] = [];
  let inCode = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode || line.startsWith('#') || line.startsWith('![') || line.startsWith('[![') || line.startsWith('<')) {
      if (chunks.length > 0) break;
      continue;
    }
    if (line === '') {
      if (chunks.length > 0) break;
      continue;
    }
    chunks.push(line.replace(/^\s*>\s*/, ''));
  }
  const text = chunks.join(' ').replace(/\s+/g, ' ').trim();
  return text.length > 180 ? `${text.slice(0, 177)}...` : text;
}

function inferSection(relativePath: string): string {
  const dir = dirname(relativePath).replace(/\\/g, '/');
  if (dir === '.' || dir === '') return 'Docs';
  const parts = dir.split('/').filter((p) => p && p !== 'docs');
  const label = parts[0] ?? 'Docs';
  return label.charAt(0).toUpperCase() + label.slice(1).replace(/[-_]/g, ' ');
}

export const markdownExtractor: DocExtractor = {
  name: 'markdown',
  description: 'Extracts titles, summaries, and frontmatter from Markdown and MDX documents.',
  match(relativePath: string): boolean {
    return /\.(md|mdx)$/i.test(relativePath) && !/^readme\.(md|mdx)$/i.test(basename(relativePath));
  },
  extract({ relativePath, content }) {
    const { meta, body } = parseFrontmatter(content);
    const title = meta['title'] ?? firstHeading(body) ?? basename(relativePath).replace(/\.(md|mdx)$/i, '');
    const summary = meta['description'] ?? meta['summary'] ?? firstParagraph(body);
    return {
      relativePath: relativePath.replace(/\\/g, '/'),
      section: meta['section'] ?? inferSection(relativePath),
      title,
      summary,
      content: body,
      priority: 50,
      tokens: estimateTokens(body),
    };
  },
};
