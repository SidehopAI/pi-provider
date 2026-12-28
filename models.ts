import type { ProviderModelConfig } from "@earendil-works/pi-coding-agent";
import catalog from "./models.json" with { type: "json" };

type ProviderChatModelConfig = Extract<ProviderModelConfig, { reasoning: boolean }>;

export const BASE_URL = "https://api.sidehop.com/v1";

// The API lowers a larger max_tokens to the model's own cap.
const MAX_TOKENS = 32768;

/** A row of Sidehop's GET /v1/models. */
export interface ListedModel {
  id: string;
  endpoint?: string;
  context_length?: number;
  pricing?: { input?: number; output?: number; cached_input?: number };
  capabilities?: { tool_calls?: boolean };
}

/** What the listing doesn't know: names, image support and thinking levels. */
export interface CatalogModel {
  id: string;
  name: string;
  reasoning: boolean;
  input: ("text" | "image")[];
  contextWindow: number;
  maxTokens: number;
  cost: { input: number; output: number; cacheRead: number; cacheWrite: number };
  /** Values of reasoning_effort that the model takes. */
  efforts?: string[];
}

const CATALOG = catalog as CatalogModel[];

/** pi works through tools, so a model without them is no use here. */
function isUsable(row: ListedModel): boolean {
  return (row.endpoint ?? "/v1/chat/completions") === "/v1/chat/completions" && row.capabilities?.tool_calls !== false;
}

function thinkingLevelMap(efforts: string[]): ProviderChatModelConfig["thinkingLevelMap"] {
  const value = (effort: string) => (efforts.includes(effort) ? effort : null);
  return {
    off: value("none"),
    minimal: value("minimal"),
    low: value("low"),
    medium: value("medium"),
    high: value("high"),
    xhigh: value("xhigh"),
    max: value("max"),
  };
}

export function toPiModel({ efforts, ...model }: CatalogModel): ProviderChatModelConfig {
  return {
    ...model,
    ...(efforts ? { thinkingLevelMap: thinkingLevelMap(efforts) } : {}),
    compat: {
      supportsStore: false,
      supportsDeveloperRole: false,
      supportsReasoningEffort: efforts !== undefined,
      supportsUsageInStreaming: true,
      maxTokensField: "max_tokens",
      thinkingFormat: "openai",
      promptCacheKeyMode: "disabled",
      supportsLongCacheRetention: false,
    },
  };
}

function fromListing(row: ListedModel) {
  const { input = 0, output = 0, cached_input: cacheRead = input } = row.pricing ?? {};
  const contextWindow = row.context_length ?? 128_000;
  return {
    contextWindow,
    maxTokens: Math.min(MAX_TOKENS, contextWindow),
    cost: { input, output, cacheRead, cacheWrite: input },
  };
}

/** Current prices and context lengths, joined with what the catalog knows. */
export function mergeListing(rows: ListedModel[], catalog: CatalogModel[] = CATALOG): CatalogModel[] {
  const known = new Map(catalog.map((model) => [model.id, model]));
  return rows.filter(isUsable).map((row) => ({
    // A model newer than this package: no images or thinking levels until an update.
    ...(known.get(row.id) ?? { id: row.id, name: row.id, reasoning: false, input: ["text" as const] }),
    ...fromListing(row),
  }));
}

export function builtInModels(): ProviderChatModelConfig[] {
  return CATALOG.map(toPiModel);
}

export async function fetchListing(signal: AbortSignal, baseUrl = BASE_URL): Promise<ListedModel[]> {
  // The list is public, so no key is sent.
  const response = await fetch(`${baseUrl}/models`, { signal });
  if (!response.ok) throw new Error(`Sidehop's model list answered ${response.status}`);
  const { data } = (await response.json()) as { data: ListedModel[] };
  return data;
}
