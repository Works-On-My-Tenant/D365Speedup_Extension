const format = "d365-speedup-favorites";
const version = 1;

export function exportFavorites(favorites: readonly string[]): string {
  return JSON.stringify({ format, version, favorites }, null, 2);
}

export function importFavorites(text: string): string[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("The selected file is not valid JSON.");
  }
  if (!data || typeof data !== "object" || !("format" in data) || data.format !== format ||
      !("version" in data) || data.version !== version ||
      !("favorites" in data) || !Array.isArray(data.favorites) ||
      !data.favorites.every((id: unknown) => typeof id === "string" && id.trim().length > 0 && id === id.trim())) {
    throw new Error("The selected file is not a supported D365 SpeedUp favorites export.");
  }
  return [...new Set<string>(data.favorites)];
}

export function mergeFavorites(existing: readonly string[], imported: readonly string[]): string[] {
  return [...new Set([...existing, ...imported])];
}
