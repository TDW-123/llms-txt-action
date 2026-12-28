import { basename } from 'node:path';
import { markdownExtractor } from './markdown.js';
import type { DocExtractor } from './types.js';

export const readmeExtractor: DocExtractor = {
  name: 'readme',
  description: 'Prioritizes README files as primary project overview entries.',
  match(relativePath: string): boolean {
    return /^readme\.(md|mdx)$/i.test(basename(relativePath));
  },
  extract(ctx) {
    const base = markdownExtractor.extract(ctx);
    return {
      ...base,
      section: 'Overview',
      priority: 10,
    };
  },
};
