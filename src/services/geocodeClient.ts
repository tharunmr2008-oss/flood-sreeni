import { GeocodedLocationResult, GeoPlaceType } from "../types/flood";

const CLIENT_GEOCODE_CACHE_KEY = "urban_flood_geocode_cache_v1";
const memoryCache = new Map<string, GeocodedLocationResult>();

let nominatimClientQueue: Promise<void> = Promise.resolve();
let lastClientNominatimAt = 0;

function waitNominatimRateSlot(): Promise<void> {
  const next = nominatimClientQueue.then(async () => {
    const elapsed = Date.now() - lastClientNominatimAt;
    if (elapsed < 1100) {
      await new Promise((resolve) => setTimeout(resolve, 1100 - elapsed));
    }
    lastClientNominatimAt = Date.now();
  });
  nominatimClientQueue = next.catch(() => {});
  return next;
}

function readCachedResult(query: string): GeocodedLocationResult | null {
  const key = query.trim().toLowerCase();
  const inMem = memoryCache.get(key);
  if (inMem) return inMem;

  try {
    const raw = window.localStorage.getItem(CLIENT_GEOCODE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, GeocodedLocationResult>;
    const hit = parsed[key];
    if (
      hit &&
      typeof hit.latitude === "number" &&
      Number.isFinite(hit.latitude) &&
      typeof hit.longitude === "number" &&
      Number.isFinite(hit.longitude)
    ) {
      memoryCache.set(key, hit);
      return hit;
    }
  } catch {
    // Ignore localStorage parse errors
  }
  return null;
}

function writeCachedResult(query: string, result: GeocodedLocationResult): void {
  const key = query.trim().toLowerCase();
  memoryCache.set(key, result);

  try {
    const raw = window.localStorage.getItem(CLIENT_GEOCODE_CACHE_KEY);
    const parsed: Record<string, GeocodedLocationResult> = raw
      ? (JSON.parse(raw) as Record<string, GeocodedLocationResult>)
      : {};

    // Omit very large boundary polygons from localStorage cache to protect quota
    const compact: GeocodedLocationResult =
      result.boundaryGeoJson &&
      JSON.stringify(result.boundaryGeoJson).length > 20000
        ? { ...result, boundaryGeoJson: undefined }
        : result;

    parsed[key] = compact;
    window.localStorage.setItem(CLIENT_GEOCODE_CACHE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore localStorage quota errors
  }
}

function inferPlaceType(addresstype?: string, type?: string): GeoPlaceType {
  const combined = `${addresstype ?? ""} ${type ?? ""}`.toLowerCase();
  if (combined.includes("state") && !combined.includes("state_district")) {
    return "state";
  }
  if (
    combined.includes("district") ||
    combined.includes("county") ||
    combined.includes("state_district")
  ) {
    return "district";
  }
  if (
    combined.includes("city") ||
    combined.includes("town") ||
    combined.includes("village") ||
    combined.includes("municipality")
  ) {
    return "city";
  }
  return "other";
}

async function parseJsonSafely(
  resp: Response,
  sourceLabel: string
): Promise<{ ok: boolean; status: number; isHtml: boolean; data: unknown; rawSnippet: string }> {
  const contentType = (resp.headers.get("content-type") ?? "").toLowerCase();
  const rawText = await resp.text();
  const trimmed = rawText.trimStart();
  const isHtml =
    trimmed.startsWith("<") ||
    contentType.includes("text/html") ||
    contentType.includes("application/xhtml");

  if (isHtml) {
    console.warn(
      `[Geocode:${sourceLabel}] Received HTML instead of JSON (HTTP ${resp.status}, content-type: ${contentType || "unknown"}):`,
      trimmed.slice(0, 180)
    );
    return {
      ok: false,
      status: resp.status,
      isHtml: true,
      data: null,
      rawSnippet: trimmed.slice(0, 180),
    };
  }

  if (!contentType.includes("json") && !trimmed.startsWith("{") && !trimmed.startsWith("[")) {
    console.warn(
      `[Geocode:${sourceLabel}] Unexpected non-JSON response (HTTP ${resp.status}, content-type: ${contentType || "unknown"}):`,
      trimmed.slice(0, 180)
    );
    return {
      ok: false,
      status: resp.status,
      isHtml: false,
      data: null,
      rawSnippet: trimmed.slice(0, 180),
    };
  }

  try {
    const parsed = JSON.parse(rawText) as unknown;
    return {
      ok: resp.ok,
      status: resp.status,
      isHtml: false,
      data: parsed,
      rawSnippet: trimmed.slice(0, 180),
    };
  } catch (err) {
    console.error(
      `[Geocode:${sourceLabel}] Failed to parse JSON (HTTP ${resp.status}):`,
      err,
      trimmed.slice(0, 180)
    );
    return {
      ok: false,
      status: resp.status,
      isHtml: false,
      data: null,
      rawSnippet: trimmed.slice(0, 180),
    };
  }
}

async function fetchDirectNominatim(
  query: string
): Promise<GeocodedLocationResult> {
  const runSearch = async (searchText: string) => {
    await waitNominatimRateSlot();
    const params = new URLSearchParams({
      q: searchText,
      format: "jsonv2",
      limit: "1",
      addressdetails: "1",
      polygon_geojson: "1",
      polygon_threshold: "0.005",
    });
    const url = `https://nominatim.openstreetmap.org/search?${params.toString()}`;
    const resp = await fetch(url, {
      headers: { Accept: "application/json" },
    });

    const parsed = await parseJsonSafely(resp, "Nominatim-Direct");
    if (parsed.isHtml) {
      throw new Error(
        `OpenStreetMap Nominatim returned an HTML page (HTTP ${parsed.status}) instead of JSON.`
      );
    }
    if (!parsed.ok || !Array.isArray(parsed.data)) {
      throw new Error(
        `OpenStreetMap Nominatim request failed (HTTP ${parsed.status}).`
      );
    }

    return parsed.data as Array<{
      lat?: string;
      lon?: string;
      display_name?: string;
      addresstype?: string;
      type?: string;
      boundingbox?: [string, string, string, string];
      geojson?: { type?: string; coordinates?: unknown };
    }>;
  };

  const hasIndia = query.toLowerCase().includes("india");
  let items = await runSearch(hasIndia ? query : `${query}, India`);
  if (items.length === 0 && !hasIndia) {
    items = await runSearch(query);
  }

  const top = items[0];
  if (!top?.lat || !top?.lon) {
    throw new Error(`No matching geographical location found for "${query}".`);
  }

  const latitude = Number(top.lat);
  const longitude = Number(top.lon);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error(`Invalid coordinates returned for "${query}".`);
  }

  let boundingBox: [number, number, number, number] | undefined;
  if (Array.isArray(top.boundingbox) && top.boundingbox.length === 4) {
    const south = Number(top.boundingbox[0]);
    const north = Number(top.boundingbox[1]);
    const west = Number(top.boundingbox[2]);
    const east = Number(top.boundingbox[3]);
    if ([south, west, north, east].every((n) => Number.isFinite(n))) {
      boundingBox = [south, west, north, east];
    }
  }

  const boundaryGeoJson =
    top.geojson &&
    (top.geojson.type === "Polygon" || top.geojson.type === "MultiPolygon") &&
    top.geojson.coordinates
      ? {
          type: top.geojson.type as "Polygon" | "MultiPolygon",
          coordinates: top.geojson.coordinates,
        }
      : undefined;

  return {
    query,
    displayName: top.display_name || query,
    latitude,
    longitude,
    boundingBox,
    placeType: inferPlaceType(top.addresstype, top.type),
    boundaryGeoJson,
    provider: "openstreetmap-nominatim",
  };
}

export async function geocodeLocationSafely(
  location: string
): Promise<GeocodedLocationResult> {
  const query = location.trim();
  if (!query) {
    throw new Error("Please enter a valid location name.");
  }

  const cached = readCachedResult(query);
  if (cached) {
    return cached;
  }

  const resp = await fetch(
    `/api/geocode?location=${encodeURIComponent(query)}`,
    {
      headers: { Accept: "application/json" },
    }
  );

  const parsed = await parseJsonSafely(resp, "Server /api/geocode");

  if (parsed.isHtml) {
    // If a static/SPA fallback returned index.html (<!doctype html>) for /api/geocode,
    // query OpenStreetMap Nominatim directly with strict HTML & status validation.
    const directResult = await fetchDirectNominatim(query);
    writeCachedResult(query, directResult);
    return directResult;
  }

  if (!parsed.ok || !parsed.data || typeof parsed.data !== "object") {
    const errPayload = parsed.data as { error?: string } | null;
    throw new Error(
      errPayload?.error ||
        `Geocoding failed (HTTP ${parsed.status}). Please verify the location name.`
    );
  }

  const data = parsed.data as GeocodedLocationResult & { error?: string };
  if (data.error) {
    throw new Error(data.error);
  }

  const latitude = Number(data.latitude);
  const longitude = Number(data.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error(`Invalid coordinates received for "${query}".`);
  }

  const normalized: GeocodedLocationResult = {
    ...data,
    latitude,
    longitude,
  };

  writeCachedResult(query, normalized);
  return normalized;
}
