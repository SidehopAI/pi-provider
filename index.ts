import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { BASE_URL, builtInModels, fetchListing, mergeListing, toPiModel } from "./models.ts";

export default function (pi: ExtensionAPI) {
  pi.registerProvider("sidehop", {
    name: "Sidehop",
    baseUrl: BASE_URL,
    apiKey: "$SIDEHOP_API_KEY",
    api: "openai-completions",
    models: builtInModels(),
    getDefaultModelId: () => "deepseek-v4.1-flash-1214",
    async refreshModels({ allowNetwork, baseUrl, signal }) {
      if (!allowNetwork) return builtInModels();
      return mergeListing(await fetchListing(signal, baseUrl)).map(toPiModel);
    },
  });
}
