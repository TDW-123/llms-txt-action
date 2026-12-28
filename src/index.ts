export { generateFromDirectory, generateFromFiles } from './core/generator.js';
export type { GenerateOptions, GenerateResult, VirtualFile } from './core/generator.js';
export { estimateTokens } from './core/tokens.js';
export {
  createDefaultExtractors,
  markdownExtractor,
  openapiExtractor,
  packageMetaExtractor,
  readmeExtractor,
} from './extractors/registry.js';
export type { DocEntry, DocExtractor, ExtractorContext } from './extractors/types.js';
