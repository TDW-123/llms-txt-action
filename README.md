# llms-txt-action

[![CI](https://github.com/TDW-123/llms-txt-action/actions/workflows/ci.yml/badge.svg)](https://github.com/TDW-123/llms-txt-action/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)

**Zero-dependency GitHub Action, CLI, and TypeScript library that automatically generates spec-compliant `/llms.txt` and `/llms-full.txt` files from your repository docs.**

## Why This Exists

AI coding agents and RAG crawlers waste thousands of tokens scraping raw HTML and scattered markdown folders. Maintaining `llms.txt` by hand goes stale on the very next PR. `llms-txt-action` regenerates both `/llms.txt` and `/llms-full.txt` automatically in under a millisecond per repo.

## Before / After

| Before | After (`llms-txt-action`) |
| --- | --- |
| Scattered `README.md`, `docs/*.md`, `openapi.json` | Single curated `/llms.txt` index + `/llms-full.txt` |
| Manual edits drift after every feature PR | Auto-generated on every push via GitHub Actions |
| No token budget visibility | Reports indexed docs and estimated tokens in Step Summary |

## Benchmark

Measured on Node.js (`npm run bench`):

| Workload | Total Docs | Total Time | Avg per Repo | Throughput |
| --- | --- | --- | --- | --- |
| 100 markdown files × 100 runs | 10,000 | 75.60 ms | 0.76 ms | **132,273 docs/sec** |

## Quick Start

### GitHub Action

```yaml
name: Update llms.txt
on:
  push:
    branches: [main]
jobs:
  llms-txt:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: TDW-123/llms-txt-action@v1
        with:
          docs-dir: '.'
          output-dir: '.'
          base-url: 'https://github.com/${{ github.repository }}/blob/main'
          include-full: 'true'
```

### CLI & Library

```bash
npx llms-txt --docs-dir docs --output-dir public --base-url https://example.com
```

In CI, add `--check` to the same command to compare the generated content with
the files on disk without writing anything. It exits `0` when both outputs match,
or `1` if either is missing or stale. Use `--no-full` to check only `llms.txt`.
With `--json`, `staleFiles` lists the missing or outdated filenames.

```ts
import { generateFromFiles } from 'llms-txt-action';

const { llmsTxt, llmsFullTxt, totalTokens } = generateFromFiles([
  { path: 'README.md', content: '# My App\n\nFast API.' },
]);
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the 5-step guide to adding a new extractor in `src/extractors/`.

## 15 Good First Issues

1. Add `yaml-openapi` extractor for `openapi.yaml` specs
2. Add `changelog` extractor for `CHANGELOG.md` release summaries
3. Add `graphql` extractor for `.graphql` / `.gql` schema files
4. Add `asciidoc` extractor for `.adoc` documentation
5. Add `rst` (reStructuredText) extractor for Python docs
6. Add `typedoc-json` extractor for API docs
7. Add `notebook` extractor for `.ipynb` markdown cells
8. Support glob patterns in `--ignore`
9. Support custom section ordering via `llms.config.json`
10. ~~Add `--check` flag to fail CI if `llms.txt` is stale~~ (implemented)
11. Add `--max-tokens` budget truncation mode
12. Add HTML/badge stripping option for cleaner summaries
13. Support optional `## Optional` section per llms.txt spec
14. Add custom link template support (GitLab / Bitbucket URLs)
15. Add `--watch` mode for local documentation authoring

## License

[MIT](LICENSE) © TDW-123
