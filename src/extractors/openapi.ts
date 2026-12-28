import { basename } from 'node:path';
import { estimateTokens } from '../core/tokens.js';
import type { DocExtractor } from './types.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export const openapiExtractor: DocExtractor = {
  name: 'openapi',
  description: 'Indexes OpenAPI/Swagger JSON specifications into API reference sections.',
  match(relativePath: string): boolean {
    return /(openapi|swagger).*\.json$/i.test(basename(relativePath));
  },
  extract({ relativePath, content }) {
    let title = basename(relativePath);
    let summary = 'OpenAPI specification.';
    let rendered = content;

    try {
      const parsed: unknown = JSON.parse(content);
      if (isRecord(parsed)) {
        const info = isRecord(parsed['info']) ? parsed['info'] : undefined;
        if (typeof info?.['title'] === 'string') title = info['title'];
        if (typeof info?.['description'] === 'string') {
          summary = info['description'].slice(0, 180);
        }
        const paths = isRecord(parsed['paths']) ? parsed['paths'] : {};
        const endpoints: string[] = [];
        for (const [route, methods] of Object.entries(paths)) {
          if (!isRecord(methods)) continue;
          for (const [method, spec] of Object.entries(methods)) {
            const desc = isRecord(spec) && typeof spec['summary'] === 'string' ? ` — ${spec['summary']}` : '';
            endpoints.push(`- \`${method.toUpperCase()} ${route}\`${desc}`);
          }
        }
        if (endpoints.length > 0) {
          rendered = `# ${title}\n\n${summary}\n\n## Endpoints\n${endpoints.join('\n')}`;
        }
      }
    } catch {
      summary = 'Invalid JSON OpenAPI file.';
    }

    return {
      relativePath: relativePath.replace(/\\/g, '/'),
      section: 'API Reference',
      title,
      summary,
      content: rendered,
      priority: 25,
      tokens: estimateTokens(rendered),
    };
  },
};
