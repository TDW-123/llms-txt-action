// src/action.ts
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join as join2 } from "node:path";

// src/core/generator.ts
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

// src/extractors/markdown.ts
import { basename, dirname } from "node:path";

// src/core/tokens.ts
function estimateTokens(text) {
  if (text.length === 0) return 0;
  const words = text.split(/\s+/).filter(Boolean).length;
  const charEstimate = Math.ceil(text.length / 4);
  return Math.max(words, charEstimate);
}

// src/extractors/markdown.ts
function parseFrontmatter(content) {
  if (!content.startsWith("---\n") && !content.startsWith("---\r\n")) {
    return { meta: {}, body: content };
  }
  const normalized = content.replace(/\r\n/g, "\n");
  const endIdx = normalized.indexOf("\n---\n", 4);
  if (endIdx === -1) return { meta: {}, body: content };
  const raw = normalized.slice(4, endIdx);
  const meta = {};
  for (const line of raw.split("\n")) {
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim().replace(/^["']|["']$/g, "");
    if (key && val) meta[key] = val;
  }
  return { meta, body: normalized.slice(endIdx + 5).trim() };
}
function firstHeading(body) {
  for (const line of body.split("\n")) {
    const match = /^#\s+(.+)$/.exec(line.trim());
    if (match?.[1]) return match[1].replace(/\s+#*$/, "").trim();
  }
  return void 0;
}
function firstParagraph(body) {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  const chunks = [];
  let inCode = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (line.startsWith("```")) {
      inCode = !inCode;
      continue;
    }
    if (inCode || line.startsWith("#") || line.startsWith("![") || line.startsWith("[![") || line.startsWith("<")) {
      if (chunks.length > 0) break;
      continue;
    }
    if (line === "") {
      if (chunks.length > 0) break;
      continue;
    }
    chunks.push(line.replace(/^\s*>\s*/, ""));
  }
  const text = chunks.join(" ").replace(/\s+/g, " ").trim();
  return text.length > 180 ? `${text.slice(0, 177)}...` : text;
}
function inferSection(relativePath) {
  const dir = dirname(relativePath).replace(/\\/g, "/");
  if (dir === "." || dir === "") return "Docs";
  const parts = dir.split("/").filter((p) => p && p !== "docs");
  const label = parts[0] ?? "Docs";
  return label.charAt(0).toUpperCase() + label.slice(1).replace(/[-_]/g, " ");
}
var markdownExtractor = {
  name: "markdown",
  description: "Extracts titles, summaries, and frontmatter from Markdown and MDX documents.",
  match(relativePath) {
    return /\.(md|mdx)$/i.test(relativePath) && !/^readme\.(md|mdx)$/i.test(basename(relativePath));
  },
  extract({ relativePath, content }) {
    const { meta, body } = parseFrontmatter(content);
    const title = meta["title"] ?? firstHeading(body) ?? basename(relativePath).replace(/\.(md|mdx)$/i, "");
    const summary = meta["description"] ?? meta["summary"] ?? firstParagraph(body);
    return {
      relativePath: relativePath.replace(/\\/g, "/"),
      section: meta["section"] ?? inferSection(relativePath),
      title,
      summary,
      content: body,
      priority: 50,
      tokens: estimateTokens(body)
    };
  }
};

// src/extractors/openapi.ts
import { basename as basename2 } from "node:path";
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
var openapiExtractor = {
  name: "openapi",
  description: "Indexes OpenAPI/Swagger JSON specifications into API reference sections.",
  match(relativePath) {
    return /(openapi|swagger).*\.json$/i.test(basename2(relativePath));
  },
  extract({ relativePath, content }) {
    let title = basename2(relativePath);
    let summary = "OpenAPI specification.";
    let rendered = content;
    try {
      const parsed = JSON.parse(content);
      if (isRecord(parsed)) {
        const info = isRecord(parsed["info"]) ? parsed["info"] : void 0;
        if (typeof info?.["title"] === "string") title = info["title"];
        if (typeof info?.["description"] === "string") {
          summary = info["description"].slice(0, 180);
        }
        const paths = isRecord(parsed["paths"]) ? parsed["paths"] : {};
        const endpoints = [];
        for (const [route, methods] of Object.entries(paths)) {
          if (!isRecord(methods)) continue;
          for (const [method, spec] of Object.entries(methods)) {
            const desc = isRecord(spec) && typeof spec["summary"] === "string" ? ` \u2014 ${spec["summary"]}` : "";
            endpoints.push(`- \`${method.toUpperCase()} ${route}\`${desc}`);
          }
        }
        if (endpoints.length > 0) {
          rendered = `# ${title}

${summary}

## Endpoints
${endpoints.join("\n")}`;
        }
      }
    } catch {
      summary = "Invalid JSON OpenAPI file.";
    }
    return {
      relativePath: relativePath.replace(/\\/g, "/"),
      section: "API Reference",
      title,
      summary,
      content: rendered,
      priority: 25,
      tokens: estimateTokens(rendered)
    };
  }
};

// src/extractors/package-meta.ts
import { basename as basename3 } from "node:path";
function isRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
var packageMetaExtractor = {
  name: "package-meta",
  description: "Extracts project metadata and scripts from root package.json.",
  match(relativePath) {
    const normalized = relativePath.replace(/\\/g, "/");
    return normalized === "package.json" || basename3(normalized) === "package.json" && !normalized.includes("/");
  },
  extract({ relativePath, content }) {
    let title = "package.json";
    let summary = "Node.js package metadata.";
    let rendered = content;
    try {
      const parsed = JSON.parse(content);
      if (isRecord2(parsed)) {
        const name = typeof parsed["name"] === "string" ? parsed["name"] : "package";
        const version = typeof parsed["version"] === "string" ? parsed["version"] : "0.0.0";
        const desc = typeof parsed["description"] === "string" ? parsed["description"] : "";
        title = `${name} (${version})`;
        summary = desc || "Package manifest and npm scripts.";
        const scripts = isRecord2(parsed["scripts"]) ? Object.entries(parsed["scripts"]).map(([k, v]) => `- \`npm run ${k}\`: \`${String(v)}\``) : [];
        rendered = `# ${title}

${summary}

${scripts.length > 0 ? `## Scripts
${scripts.join("\n")}` : ""}`.trim();
      }
    } catch {
      summary = "Unparseable package.json.";
    }
    return {
      relativePath: relativePath.replace(/\\/g, "/"),
      section: "Metadata",
      title,
      summary,
      content: rendered,
      priority: 90,
      tokens: estimateTokens(rendered)
    };
  }
};

// src/extractors/readme.ts
import { basename as basename4 } from "node:path";
var readmeExtractor = {
  name: "readme",
  description: "Prioritizes README files as primary project overview entries.",
  match(relativePath) {
    return /^readme\.(md|mdx)$/i.test(basename4(relativePath));
  },
  extract(ctx) {
    const base = markdownExtractor.extract(ctx);
    return {
      ...base,
      section: "Overview",
      priority: 10
    };
  }
};

// src/extractors/registry.ts
function createDefaultExtractors() {
  return [readmeExtractor, openapiExtractor, packageMetaExtractor, markdownExtractor];
}

// src/core/generator.ts
var DEFAULT_IGNORE = /* @__PURE__ */ new Set(["node_modules", "dist", ".git", "coverage", ".github"]);
function walkFiles(root, current, ignore, out) {
  for (const name of readdirSync(current)) {
    if (ignore.has(name)) continue;
    if (name === "llms.txt" || name === "llms-full.txt") continue;
    const full = join(current, name);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      walkFiles(root, full, ignore, out);
    } else if (stat.isFile()) {
      out.push(relative(root, full).replace(/\\/g, "/"));
    }
  }
}
function formatLink(relativePath, baseUrl) {
  const clean = relativePath.replace(/^\.?\//, "");
  if (!baseUrl) return clean;
  return `${baseUrl.replace(/\/+$/, "")}/${clean}`;
}
function generateFromFiles(files, options = {}) {
  const extractors = options.extractors ?? createDefaultExtractors();
  const baseUrl = options.baseUrl ?? "";
  const entries = [];
  for (const file of files) {
    const normalized = file.path.replace(/\\/g, "/");
    const extractor = extractors.find((ext) => ext.match(normalized));
    if (!extractor) continue;
    entries.push(extractor.extract({ relativePath: normalized, content: file.content }));
  }
  entries.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    if (a.section !== b.section) return a.section.localeCompare(b.section);
    return a.relativePath.localeCompare(b.relativePath);
  });
  const primaryOverview = entries.find((e) => e.section === "Overview");
  const title = options.title || primaryOverview?.title || "Project Documentation";
  const description = options.description || primaryOverview?.summary || "Machine-readable documentation index generated by llms-txt-action.";
  const grouped = /* @__PURE__ */ new Map();
  for (const entry of entries) {
    const bucket = grouped.get(entry.section);
    if (bucket) bucket.push(entry);
    else grouped.set(entry.section, [entry]);
  }
  const indexLines = [`# ${title}`, "", `> ${description}`, ""];
  for (const [section, items] of grouped) {
    indexLines.push(`## ${section}`);
    for (const item of items) {
      const url = formatLink(item.relativePath, baseUrl);
      const suffix = item.summary ? `: ${item.summary}` : "";
      indexLines.push(`- [${item.title}](${url})${suffix}`);
    }
    indexLines.push("");
  }
  const llmsTxt = indexLines.join("\n").trimEnd() + "\n";
  let llmsFullTxt = "";
  if (options.includeFull !== false) {
    const fullParts = [`# ${title}`, "", `> ${description}`, ""];
    for (const item of entries) {
      fullParts.push(`---`, `<!-- source: ${item.relativePath} -->`, "", item.content.trim(), "");
    }
    llmsFullTxt = fullParts.join("\n").trimEnd() + "\n";
  }
  const totalTokens = entries.reduce((sum, entry) => sum + entry.tokens, 0) || estimateTokens(llmsTxt);
  return { llmsTxt, llmsFullTxt, entries, totalTokens, title, description };
}
function generateFromDirectory(options = {}) {
  const docsDir = options.docsDir ?? ".";
  const ignore = new Set(options.ignore ?? DEFAULT_IGNORE);
  const paths = [];
  walkFiles(docsDir, docsDir, ignore, paths);
  const files = paths.map((p) => ({
    path: p,
    content: readFileSync(join(docsDir, p), "utf8")
  }));
  return generateFromFiles(files, options);
}

// src/action.ts
function getInput(name, fallback) {
  const key = `INPUT_${name.replace(/[^a-zA-Z0-9]/g, "_").toUpperCase()}`;
  const value = process.env[key];
  return value !== void 0 && value.trim() !== "" ? value.trim() : fallback;
}
function setOutput(name, value) {
  const outFile = process.env["GITHUB_OUTPUT"];
  if (outFile) {
    appendFileSync(outFile, `${name}=${value}
`, "utf8");
  }
}
function run() {
  const docsDir = getInput("docs-dir", ".");
  const outputDir = getInput("output-dir", ".");
  const baseUrl = getInput("base-url", "");
  const title = getInput("title", "");
  const description = getInput("description", "");
  const includeFull = getInput("include-full", "true").toLowerCase() !== "false";
  const ignoreRaw = getInput("ignore", "node_modules,dist,.git,coverage");
  const ignore = ignoreRaw.split(",").map((s) => s.trim()).filter(Boolean);
  const result = generateFromDirectory({
    docsDir,
    baseUrl: baseUrl || void 0,
    title: title || void 0,
    description: description || void 0,
    includeFull,
    ignore
  });
  mkdirSync(outputDir, { recursive: true });
  const llmsTxtPath = join2(outputDir, "llms.txt");
  writeFileSync(llmsTxtPath, result.llmsTxt, "utf8");
  let llmsFullPath = "";
  if (includeFull) {
    llmsFullPath = join2(outputDir, "llms-full.txt");
    writeFileSync(llmsFullPath, result.llmsFullTxt, "utf8");
  }
  setOutput("llms-txt-path", llmsTxtPath);
  setOutput("llms-full-path", llmsFullPath);
  setOutput("document-count", String(result.entries.length));
  setOutput("estimated-tokens", String(result.totalTokens));
  const summaryFile = process.env["GITHUB_STEP_SUMMARY"];
  if (summaryFile) {
    const md = [
      "### llms-txt-action summary",
      `- Indexed documents: **${result.entries.length}**`,
      `- Estimated tokens: **${result.totalTokens.toLocaleString("en-US")}**`,
      `- Generated: \`${llmsTxtPath}\`${llmsFullPath ? `, \`${llmsFullPath}\`` : ""}`,
      ""
    ].join("\n");
    appendFileSync(summaryFile, md, "utf8");
  }
  console.log(`Generated ${llmsTxtPath} (${result.entries.length} docs, ~${result.totalTokens} tokens).`);
}
try {
  run();
} catch (error) {
  console.error(`::error::llms-txt-action failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
