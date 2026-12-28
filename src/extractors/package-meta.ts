import { basename } from 'node:path';
import { estimateTokens } from '../core/tokens.js';
import type { DocExtractor } from './types.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export const packageMetaExtractor: DocExtractor = {
  name: 'package-meta',
  description: 'Extracts project metadata and scripts from root package.json.',
  match(relativePath: string): boolean {
    const normalized = relativePath.replace(/\\/g, '/');
    return normalized === 'package.json' || basename(normalized) === 'package.json' && !normalized.includes('/');
  },
  extract({ relativePath, content }) {
    let title = 'package.json';
    let summary = 'Node.js package metadata.';
    let rendered = content;
    try {
      const parsed: unknown = JSON.parse(content);
      if (isRecord(parsed)) {
        const name = typeof parsed['name'] === 'string' ? parsed['name'] : 'package';
        const version = typeof parsed['version'] === 'string' ? parsed['version'] : '0.0.0';
        const desc = typeof parsed['description'] === 'string' ? parsed['description'] : '';
        title = `${name} (${version})`;
        summary = desc || 'Package manifest and npm scripts.';
        const scripts = isRecord(parsed['scripts'])
          ? Object.entries(parsed['scripts']).map(([k, v]) => `- \`npm run ${k}\`: \`${String(v)}\``)
          : [];
        rendered = `# ${title}\n\n${summary}\n\n${scripts.length > 0 ? `## Scripts\n${scripts.join('\n')}` : ''}`.trim();
      }
    } catch {
      summary = 'Unparseable package.json.';
    }

    return {
      relativePath: relativePath.replace(/\\/g, '/'),
      section: 'Metadata',
      title,
      summary,
      content: rendered,
      priority: 90,
      tokens: estimateTokens(rendered),
    };
  },
};
