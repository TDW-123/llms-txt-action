export interface DocEntry {
  readonly relativePath: string;
  readonly section: string;
  readonly title: string;
  readonly summary: string;
  readonly content: string;
  readonly priority: number;
  readonly tokens: number;
}

export interface ExtractorContext {
  readonly relativePath: string;
  readonly content: string;
}

export interface DocExtractor {
  readonly name: string;
  readonly description: string;
  match(relativePath: string): boolean;
  extract(ctx: ExtractorContext): DocEntry;
}
