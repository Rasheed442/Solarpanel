export const MAPBOX_ACCESS_TOKEN =
  process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN ?? "";

export const MAPBOX_STYLE_URL = "mapbox://styles/mapbox/dark-v11";

export function isValidMapboxAccessToken(token: string): boolean {
  const normalized = token.trim();
  return (
    normalized.startsWith("pk.") &&
    normalized.length > 20 &&
    !normalized.toLowerCase().includes("your-mapbox")
  );
}

let mapboxInitialized = false;

export function ensureMapboxInitialized(): boolean {
  if (!isValidMapboxAccessToken(MAPBOX_ACCESS_TOKEN)) {
    return false;
  }

  if (!mapboxInitialized) {
    const Mapbox = require("@rnmapbox/maps").default;
    Mapbox.setAccessToken(MAPBOX_ACCESS_TOKEN);
    mapboxInitialized = true;
  }

  return true;
}
