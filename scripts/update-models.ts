// Writes current prices and context lengths into models.json. A model that is
// new there needs its name, image support and thinking levels filled in by hand.
import { readFile, writeFile } from "node:fs/promises";
import { type CatalogModel, fetchListing, mergeListing } from "../models.ts";

const file = new URL("../models.json", import.meta.url);
const before = JSON.parse(await readFile(file, "utf8")) as CatalogModel[];
const after = mergeListing(await fetchListing(AbortSignal.timeout(10_000)), before);
await writeFile(file, `${JSON.stringify(after, null, 2)}\n`);

const known = new Set(before.map((model) => model.id));
const added = after.filter((model) => !known.has(model.id));
console.log(`${after.length} models written. To fill in by hand: ${added.map((model) => model.id).join(", ") || "none"}`);
