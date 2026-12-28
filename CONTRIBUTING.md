# Contributing to llms-txt-action

## First PR in 2 Minutes
1. Create a file `src/extractors/<format>.ts` implementing `DocExtractor` (`name`, `description`, `match`, `extract`).
2. Add it to `createDefaultExtractors()` in `src/extractors/registry.ts`.
3. Add a test case in `tests/generator.test.mjs`.
4. Run `npm run typecheck && npm run build && npm test`.
5. Open a PR with the updated `dist/index.js` bundle.

Please keep runtime dependencies at zero and TypeScript strictly typed (no `any`).
