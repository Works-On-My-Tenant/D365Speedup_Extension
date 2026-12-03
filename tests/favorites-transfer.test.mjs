import { test } from "node:test";
import assert from "node:assert/strict";
import { exportFavorites, importFavorites, mergeFavorites } from "../dist/favoritesTransfer.js";

test("exports favorite IDs and merges an import without duplicates or reordering existing favorites", () => {
  const file = exportFavorites(["recordCounter", "futureTool", "recordCounter"]);
  const imported = importFavorites(file);
  assert.deepEqual(imported, ["recordCounter", "futureTool"]);
  assert.deepEqual(mergeFavorites(["flags", "recordCounter"], imported), ["flags", "recordCounter", "futureTool"]);
  assert.deepEqual(importFavorites(exportFavorites([])), []);
});

test("rejects malformed or unsupported files rather than partially importing them", () => {
  assert.throws(() => importFavorites("{"), /valid JSON/);
  for (const data of [
    null,
    [],
    { format: "other", version: 1, favorites: [] },
    { format: "d365-speedup-favorites", version: 2, favorites: [] },
    { format: "d365-speedup-favorites", version: 1, favorites: "name" },
    { format: "d365-speedup-favorites", version: 1, favorites: ["good", 42] },
    { format: "d365-speedup-favorites", version: 1, favorites: [""] },
    { format: "d365-speedup-favorites", version: 1, favorites: [" name "] },
  ]) {
    assert.throws(() => importFavorites(JSON.stringify(data)), /not a supported/);
  }
});
