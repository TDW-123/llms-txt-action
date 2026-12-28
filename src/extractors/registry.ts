import { markdownExtractor } from './markdown.js';
import { openapiExtractor } from './openapi.js';
import { packageMetaExtractor } from './package-meta.js';
import { readmeExtractor } from './readme.js';
import type { DocExtractor } from './types.js';

export function createDefaultExtractors(): DocExtractor[] {
  return [readmeExtractor, openapiExtractor, packageMetaExtractor, markdownExtractor];
}

export { markdownExtractor, openapiExtractor, packageMetaExtractor, readmeExtractor };
export type { DocEntry, DocExtractor, ExtractorContext } from './types.js';
