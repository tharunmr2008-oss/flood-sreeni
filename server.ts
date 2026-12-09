import "dotenv/config";
import express, { Request, Response as ExpressResponse } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  AnalyzeFloodInput,
  computePrototypeRuleEstimate,
  normalizeRiskLevel,
  validateFloodInput,
} from "./src/shared/floodAnalysisShared";
import { AnalyzeFloodApiResponse } from "./src/types/flood";
import {
  SESSION_COOKIE_NAME,
  authenticateUserAccount,
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  createSessionToken,
  isAuthStorageAvailable,
  parseCookieHeader,
  registerUserAccount,
  revokeSessionToken,
  verifySessionToken,
} from "./server/authStore";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type AnalyzeFloodRequest = AnalyzeFloodInput;
type AnalyzeFloodResponse = AnalyzeFloodApiResponse;

function getConfiguredGeminiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (
    !key ||
    key === "MY_GEMINI_API_KEY" ||
    key === "YOUR_GEMINI_API_KEY"
  ) {
    return null;
  }
  return key;
}

async function callGeminiModel(
  apiKey: string,
  model: string,
  input: AnalyzeFloodRequest
): Promise<AnalyzeFloodResponse> {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  const prompt = [
    `Analyze this exact urban flood observation:`,
    `- Location: ${input.location}`,
    `- Rainfall: ${input.rainfall} mm`,
    `- Water Level: ${input.waterLevel} m`,
    `- Weather Condition: ${input.weatherCondition}`,
    input.timestamp ? `- Observation Time: ${input.timestamp}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const config: Record<string, unknown> = {
    systemInstruction:
      "You are a clear, beginner-friendly urban flood risk advisor for an emergency response prototype. " +
      "Classify the estimated flood risk strictly as 'Low', 'Medium', or 'High'. " +
      "Write a short, simple 2-3 sentence explanation in plain everyday language referencing the exact Location, Rainfall (mm), Water Level (m), and Weather Condition provided. " +
      "Provide 3 to 4 concise, practical safety recommendations. " +
      "Never claim live sensor feeds or issue official government warnings.",
    responseMimeType: "application/json",
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        riskLevel: {
          type: Type.STRING,
          description: "Estimated flood risk level. Must be exactly Low, Medium, or High.",
        },
        explanation: {
          type: Type.STRING,
          description: "Short, simple 2-3 sentence explanation of the flood risk estimate.",
        },
        recommendations: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "3 to 4 basic, practical safety recommendations.",
        },
      },
      required: ["riskLevel", "explanation", "recommendations"],
    },
  };

  if (model === "gemini-4-hydrogen") {
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
  } else if (model === "gemini-3.1-flash-lite") {
    config.thinkingConfig = { thinkingLevel: ThinkingLevel.MINIMAL };
  }

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config,
  });

  const rawText = (response.text ?? "").trim();
  if (!rawText) {
    throw new Error("Empty response received from Gemini AI.");
  }

  const parsed = JSON.parse(rawText) as {
    riskLevel?: string;
    explanation?: string;
    recommendations?: string[];
  };

  return {
    riskLevel: normalizeRiskLevel(parsed.riskLevel),
    explanation:
      typeof parsed.explanation === "string" && parsed.explanation.trim().length > 0
        ? parsed.explanation.trim()
        : `For ${input.location}, ${input.rainfall} mm of rainfall and a ${input.waterLevel} m water level under ${input.weatherCondition} conditions were evaluated.`,
    recommendations:
      Array.isArray(parsed.recommendations) && parsed.recommendations.length > 0
        ? parsed.recommendations
            .filter((r): r is string => typeof r === "string" && r.trim().length > 0)
            .slice(0, 5)
        : [
            "Monitor local weather and drainage updates.",
            "Avoid walking or driving through standing water.",
            "Follow official municipal emergency guidance.",
          ],
    analysisSource: "gemini-ai",
    modelUsed: model,
    disclaimer: "Prototype AI estimate only — not an official flood warning or live forecast.",
  };
}

function extractReadableErrorMessage(err: unknown): string {
  const fallback = "Gemini AI is temporarily unavailable.";
  if (!(err instanceof Error)) return fallback;

  const raw = err.message.trim();
  if (raw.startsWith("{")) {
    try {
      const parsed = JSON.parse(raw) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed?.error?.message) {
        return parsed.error.message;
      }
    } catch {
      // Fall through to raw message
    }
  }
  return raw || fallback;
}

async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  label = "Request"
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`${label} timed out.`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function analyzeWithGeminiOrFallback(
  apiKey: string,
  input: AnalyzeFloodRequest
): Promise<AnalyzeFloodResponse> {
  const modelsToTry = ["gemini-4-hydrogen", "gemini-3.1-flash-lite"];
  let lastError: unknown = null;

  for (const model of modelsToTry) {
    try {
      return await withTimeout(callGeminiModel(apiKey, model, input), 8000, "Gemini AI request");
    } catch (err) {
      lastError = err;
      console.warn(
        `Gemini model ${model} failed, trying fallback:`,
        extractReadableErrorMessage(err)
      );
    }
  }

  const reason = extractReadableErrorMessage(lastError);
  return computePrototypeRuleEstimate(
    input,
    `Gemini AI was unavailable (${reason}). Showing prototype rule-based analysis.`
  );
}

type GeoPlaceType = "city" | "district" | "state" | "other";

interface GeocodeApiResponse {
  query: string;
  displayName: string;
  latitude: number;
  longitude: number;
  boundingBox?: [number, number, number, number];
  placeType: GeoPlaceType;
  boundaryGeoJson?: {
    type: "Polygon" | "MultiPolygon";
    coordinates: unknown;
  };
  provider: "maptiler" | "openstreetmap-nominatim";
}

let maptilerRejected = false;

function getConfiguredMaptilerKey(): string | null {
  if (maptilerRejected) return null;
  const key =
    process.env.MAPTILER_API_KEY?.trim() ||
    process.env.GEOCODING_API_KEY?.trim();
  if (
    !key ||
    key === "MY_MAPTILER_API_KEY" ||
    key === "YOUR_MAPTILER_API_KEY" ||
    key === "MY_GEOCODING_API_KEY"
  ) {
    return null;
  }
  return key;
}

function inferPlaceTypeFromMapTiler(placeTypes?: string[]): GeoPlaceType {
  if (!Array.isArray(placeTypes)) return "other";
  if (placeTypes.includes("region") || placeTypes.includes("state")) return "state";
  if (
    placeTypes.includes("county") ||
    placeTypes.includes("subregion") ||
    placeTypes.includes("district")
  ) {
    return "district";
  }
  if (
    placeTypes.includes("municipality") ||
    placeTypes.includes("city") ||
    placeTypes.includes("town") ||
    placeTypes.includes("village") ||
    placeTypes.includes("place")
  ) {
    return "city";
  }
  return "other";
}

function inferPlaceTypeFromNominatim(
  addresstype?: string,
  type?: string
): GeoPlaceType {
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

const GEOCODE_CACHE = new Map<
  string,
  { data: GeocodeApiResponse; cachedAt: number }
>();
const GEOCODE_CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

let nominatimQueue: Promise<void> = Promise.resolve();
let lastNominatimRequestAt = 0;

function scheduleNominatimSlot(): Promise<void> {
  const next = nominatimQueue.then(async () => {
    const elapsed = Date.now() - lastNominatimRequestAt;
    if (elapsed < 1100) {
      await new Promise((resolve) => setTimeout(resolve, 1100 - elapsed));
    }
    lastNominatimRequestAt = Date.now();
  });
  nominatimQueue = next.catch(() => {});
  return next;
}

async function readSafeJsonResponse(
  resp: Response,
  providerLabel: string
): Promise<unknown> {
  const contentType = (resp.headers.get("content-type") ?? "").toLowerCase();
  const rawText = await resp.text();
  const trimmed = rawText.trimStart();

  if (!resp.ok) {
    console.error(
      `[Geocode:${providerLabel}] HTTP ${resp.status} (${contentType || "unknown"}):`,
      trimmed.slice(0, 220)
    );
    throw new Error(
      `${providerLabel} returned HTTP ${resp.status}. Please try again in a moment.`
    );
  }

  if (trimmed.startsWith("<") || (!contentType.includes("json") && !trimmed.startsWith("[") && !trimmed.startsWith("{"))) {
    console.error(
      `[Geocode:${providerLabel}] Non-JSON response (${contentType || "unknown"}, HTTP ${resp.status}):`,
      trimmed.slice(0, 220)
    );
    throw new Error(
      `${providerLabel} returned an HTML or non-JSON response instead of valid location data.`
    );
  }

  try {
    return JSON.parse(rawText);
  } catch (parseErr) {
    console.error(
      `[Geocode:${providerLabel}] JSON parse error (HTTP ${resp.status}):`,
      parseErr,
      trimmed.slice(0, 220)
    );
    throw new Error(`${providerLabel} returned malformed JSON location data.`);
  }
}

async function geocodeWithMapTiler(
  apiKey: string,
  query: string
): Promise<GeocodeApiResponse> {
  const runLookup = async (countryParam: string) => {
    const url = `https://api.maptiler.com/geocoding/${encodeURIComponent(
      query
    )}.json?key=${encodeURIComponent(apiKey)}${countryParam}&limit=1`;
    const resp = await fetch(url, {
      headers: { Accept: "application/json" },
    });
    return (await readSafeJsonResponse(resp, "MapTiler Geocoding")) as {
      features?: Array<{
        center?: [number, number];
        bbox?: [number, number, number, number];
        place_name?: string;
        place_type?: string[];
      }>;
    };
  };

  let data = await runLookup("&country=in");
  if (!data.features || data.features.length === 0) {
    data = await runLookup("");
  }

  const feature = data.features?.[0];
  if (!feature?.center || feature.center.length < 2) {
    throw new Error(`No matching geographical location found for "${query}".`);
  }

  const lon = Number(feature.center[0]);
  const lat = Number(feature.center[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error(`Invalid coordinates returned for "${query}".`);
  }

  const boundingBox: [number, number, number, number] | undefined =
    feature.bbox && feature.bbox.length === 4
      ? [
          Number(feature.bbox[1]),
          Number(feature.bbox[0]),
          Number(feature.bbox[3]),
          Number(feature.bbox[2]),
        ]
      : undefined;

  return {
    query,
    displayName: feature.place_name || query,
    latitude: lat,
    longitude: lon,
    boundingBox,
    placeType: inferPlaceTypeFromMapTiler(feature.place_type),
    provider: "maptiler",
  };
}

async function geocodeWithNominatim(query: string): Promise<GeocodeApiResponse> {
  const runLookup = async (searchText: string) => {
    await scheduleNominatimSlot();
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
      headers: {
        "User-Agent": "UrbanFloodIntelligencePlatform/1.0 (https://localhost)",
        Accept: "application/json",
      },
    });
    return (await readSafeJsonResponse(
      resp,
      "OpenStreetMap Nominatim"
    )) as Array<{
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
  const primaryQuery = hasIndia ? query : `${query}, India`;
  let items = await runLookup(primaryQuery);
  if ((!Array.isArray(items) || items.length === 0) && !hasIndia) {
    items = await runLookup(query);
  }

  const top = items[0];
  if (!top?.lat || !top?.lon) {
    throw new Error(`No matching geographical location found for "${query}".`);
  }

  const lat = Number(top.lat);
  const lon = Number(top.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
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
    latitude: lat,
    longitude: lon,
    boundingBox,
    placeType: inferPlaceTypeFromNominatim(top.addresstype, top.type),
    boundaryGeoJson,
    provider: "openstreetmap-nominatim",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "64kb" }));

  const handleHealth = (_req: Request, res: ExpressResponse) => {
    const geminiConfigured = getConfiguredGeminiKey() !== null;
    const maptilerConfigured = getConfiguredMaptilerKey() !== null;
    res.json({
      ok: true,
      geminiConfigured,
      maptilerConfigured,
      databaseConnected: false,
      storageMode: "local-demo",
    });
  };

  app.get("/api/health", handleHealth);
  app.get("/.netlify/functions/health", handleHealth);

  app.get("/api/geocode", async (req, res) => {
    const rawLocation = req.query.location;
    const query = typeof rawLocation === "string" ? rawLocation.trim() : "";

    if (!query || query.length > 120) {
      res.status(400).json({
        error: "Please enter a valid city, district, or state name (1–120 characters).",
      });
      return;
    }

    const cacheKey = query.toLowerCase();
    const cached = GEOCODE_CACHE.get(cacheKey);
    if (cached && Date.now() - cached.cachedAt < GEOCODE_CACHE_TTL_MS) {
      res.json(cached.data);
      return;
    }

    const maptilerKey = getConfiguredMaptilerKey();

    try {
      let result: GeocodeApiResponse;
      if (maptilerKey) {
        try {
          result = await withTimeout(
            geocodeWithMapTiler(maptilerKey, query),
            10000,
            "MapTiler geocoding request"
          );
        } catch (maptilerErr) {
          const msg =
            maptilerErr instanceof Error ? maptilerErr.message : String(maptilerErr);
          if (msg.includes("HTTP 401") || msg.includes("HTTP 403")) {
            maptilerRejected = true;
          }
          console.warn(
            `[API /api/geocode] MapTiler unavailable (${msg}); falling back to OpenStreetMap Nominatim for "${query}".`
          );
          result = await withTimeout(
            geocodeWithNominatim(query),
            10000,
            "OpenStreetMap Nominatim request"
          );
        }
      } else {
        result = await withTimeout(
          geocodeWithNominatim(query),
          10000,
          "OpenStreetMap Nominatim request"
        );
      }
      GEOCODE_CACHE.set(cacheKey, { data: result, cachedAt: Date.now() });
      res.json(result);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : `Unable to geocode "${query}". Please check the location name and try again.`;
      console.error(`[API /api/geocode] Failed for "${query}":`, message);
      const status = message.includes("No matching geographical location")
        ? 404
        : 502;
      res.status(status).json({ error: message });
    }
  });

  const handleAnalyzeFlood = async (req: Request, res: ExpressResponse) => {
    const validated = validateFloodInput(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const validatedInput = validated.data;
    const apiKey = getConfiguredGeminiKey();
    if (!apiKey) {
      res.json(
        computePrototypeRuleEstimate(
          validatedInput,
          "Gemini AI key is not configured. Showing clearly labelled prototype rule-based analysis instead of a Gemini AI prediction."
        )
      );
      return;
    }

    const result = await analyzeWithGeminiOrFallback(apiKey, validatedInput);
    res.json(result);
  };

  app.post("/api/analyze-flood", handleAnalyzeFlood);
  app.post("/.netlify/functions/analyzeFlood", handleAnalyzeFlood);

  const isHttpsRequest = (req: Request): boolean => {
    const xfProto = req.headers["x-forwarded-proto"];
    if (typeof xfProto === "string") {
      return xfProto.split(",")[0].trim().toLowerCase() === "https";
    }
    return req.secure;
  };

  const hasTrustedOriginOrHeader = (req: Request): boolean => {
    if (req.headers["x-requested-with"] === "XMLHttpRequest") return true;
    const authHeader = req.headers.authorization;
    if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
      return true;
    }
    const origin = req.headers.origin;
    const host = (req.headers["x-forwarded-host"] || req.headers.host) as
      | string
      | undefined;
    if (origin && host) {
      try {
        return new URL(origin).host === host;
      } catch {
        return false;
      }
    }
    return !origin;
  };

  const extractSessionToken = (req: Request): string | undefined => {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      if (token) return token;
    }
    const cookies = parseCookieHeader(req.headers.cookie);
    return cookies[SESSION_COOKIE_NAME];
  };

  app.get("/api/auth/session", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    const storageAvailable = isAuthStorageAvailable();
    const token = extractSessionToken(req);
    const session = verifySessionToken(token);
    if (!session) {
      res.json({
        authenticated: false,
        user: null,
        storageAvailable,
      });
      return;
    }
    res.json({
      authenticated: true,
      user: { id: session.uid, username: session.sub },
      expiresAt: new Date(session.exp * 1000).toISOString(),
      storageAvailable,
    });
  });

  app.post("/api/auth/register", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!hasTrustedOriginOrHeader(req)) {
      res.status(403).json({ error: "Forbidden request origin." });
      return;
    }
    const body = (req.body ?? {}) as {
      username?: unknown;
      password?: unknown;
      confirmPassword?: unknown;
    };
    const outcome = await registerUserAccount(
      body.username,
      body.password,
      body.confirmPassword
    );
    if (!outcome.ok) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }
    res.status(201).json({
      ok: true,
      user: outcome.user,
      message: "Account created successfully. You can now log in.",
    });
  });

  app.post("/api/auth/login", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!hasTrustedOriginOrHeader(req)) {
      res.status(403).json({ error: "Forbidden request origin." });
      return;
    }
    const body = (req.body ?? {}) as {
      username?: unknown;
      password?: unknown;
    };
    const outcome = await authenticateUserAccount(body.username, body.password);
    if (!outcome.ok) {
      res.status(outcome.status).json({ error: outcome.error });
      return;
    }

    const { token, expiresAt } = createSessionToken(outcome.user);
    res.setHeader(
      "Set-Cookie",
      buildSessionCookieHeader(token, isHttpsRequest(req))
    );
    res.json({
      ok: true,
      user: outcome.user,
      token,
      expiresAt,
      message: `Login successful. Welcome, ${outcome.user.username}!`,
    });
  });

  app.post("/api/auth/logout", (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (!hasTrustedOriginOrHeader(req)) {
      res.status(403).json({ error: "Forbidden request origin." });
      return;
    }
    const token = extractSessionToken(req);
    revokeSessionToken(token);
    res.setHeader(
      "Set-Cookie",
      buildClearSessionCookieHeader(isHttpsRequest(req))
    );
    res.json({ ok: true, message: "You have been logged out." });
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*splat}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
