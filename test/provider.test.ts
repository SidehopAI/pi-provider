import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { after, before, test } from "node:test";
import type { ExtensionAPI, ProviderConfig } from "@earendil-works/pi-coding-agent";
import register from "../index.ts";
import { builtInModels, mergeListing, toPiModel } from "../models.ts";

const LISTING = {
  data: [
    {
      id: "deepseek-v4.1-flash-1214",
      endpoint: "/v1/chat/completions",
      context_length: 1000,
      pricing: { input: 9, output: 10, cached_input: 1 },
      capabilities: { tool_calls: true },
    },
    { id: "brand-new-model", endpoint: "/v1/chat/completions", context_length: 64000, capabilities: { tool_calls: true } },
    { id: "venice-uncensored-1.2", endpoint: "/v1/chat/completions", capabilities: { tool_calls: false } },
    { id: "clef-2", endpoint: "/v1/decisions", capabilities: { tool_calls: false } },
  ],
};

let server: Server;
let baseUrl: string;
let status = 200;

before(async () => {
  server = createServer((_request, response) => {
    response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(LISTING));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert(address && typeof address === "object");
  baseUrl = `http://127.0.0.1:${address.port}`;
});
after(() => server.close());

function registered(): ProviderConfig {
  let config: ProviderConfig | undefined;
  register({ registerProvider: (_name: string, value: ProviderConfig) => (config = value) } as unknown as ExtensionAPI);
  assert(config);
  return config;
}

function refresh(allowNetwork: boolean) {
  const context = { allowNetwork, baseUrl, signal: AbortSignal.timeout(5000) };
  return registered().refreshModels!(context as Parameters<NonNullable<ProviderConfig["refreshModels"]>>[0]);
}

test("every built-in model has a context window, a price and a unique id", () => {
  const models = builtInModels();
  assert(models.length >= 40);
  assert.equal(new Set(models.map((model) => model.id)).size, models.length);
  for (const model of models) {
    assert(model.contextWindow > 0 && model.maxTokens <= model.contextWindow, model.id);
    assert(model.cost.output > 0, model.id);
  }
});

test("the default model is in the list", () => {
  const config = registered();
  assert(config.models!.some((model) => model.id === config.getDefaultModelId!()));
});

test("thinking levels the model doesn't take are hidden", () => {
  const base = { id: "m", name: "M", reasoning: true, input: ["text" as const], contextWindow: 1, maxTokens: 1, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 } };
  const model = toPiModel({ ...base, efforts: ["low", "high"] });
  assert.deepEqual(model.thinkingLevelMap, { off: null, minimal: null, low: "low", medium: null, high: "high", xhigh: null, max: null });
  assert.equal(toPiModel(base).thinkingLevelMap, undefined);
});

test("a refresh takes prices from the listing and names from the catalog", async () => {
  status = 200;
  const models = await refresh(true);
  assert.deepEqual(models.map((model) => model.id), ["deepseek-v4.1-flash-1214", "brand-new-model"]);
  assert.equal(models[0].name, "DeepSeek V4.1 Flash 1214");
  assert.deepEqual(models[0].cost, { input: 9, output: 10, cacheRead: 1, cacheWrite: 9 });
  assert.deepEqual(models[1].input, ["text"]);
});

test("offline, the built-in list is used", async () => {
  assert.equal((await refresh(false)).length, builtInModels().length);
});

test("a failed refresh is an error, so pi keeps the list it has", async () => {
  status = 500;
  await assert.rejects(refresh(true), /answered 500/);
});

test("a listing row without details still gives a usable model", () => {
  const [model] = mergeListing([{ id: "bare" }]);
  assert.equal(model.contextWindow, 128_000);
  assert.deepEqual(model.cost, { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 });
});
