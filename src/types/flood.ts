export const WEATHER_CONDITIONS = [
  "Clear",
  "Cloudy",
  "Rainy",
  "Heavy Rain",
] as const;

export type WeatherCondition = (typeof WEATHER_CONDITIONS)[number];

export type RiskLevel = "Low" | "Medium" | "High";

export type NavSection =
  | "dashboard"
  | "monitoring"
  | "risk-mapping"
  | "risk-analysis"
  | "alerts"
  | "reports";

export type GeoPlaceType = "city" | "district" | "state" | "other";

export interface GeoJsonBoundary {
  type: "Polygon" | "MultiPolygon";
  coordinates: unknown;
}

export interface GeocodedLocationResult {
  query: string;
  displayName: string;
  latitude: number;
  longitude: number;
  boundingBox?: [number, number, number, number]; // [south, west, north, east]
  placeType: GeoPlaceType;
  boundaryGeoJson?: GeoJsonBoundary;
  provider: "maptiler" | "openstreetmap-nominatim";
}

export interface FloodRecord {
  id: string;
  location: string;
  rainfall: number;
  waterLevel: number;
  weatherCondition: WeatherCondition;
  timestamp: string;
  riskLevel: RiskLevel;
  explanation: string;
  recommendations: string[];
  analysisSource: "gemini-ai" | "prototype-rules";
  modelUsed?: string;
  fallbackNotice?: string;
  latitude?: number;
  longitude?: number;
  boundingBox?: [number, number, number, number];
  placeType?: GeoPlaceType;
  resolvedDisplayName?: string;
  boundaryGeoJson?: GeoJsonBoundary;
  geocodingProvider?: "maptiler" | "openstreetmap-nominatim";
}

export interface AnalyzeFloodApiResponse {
  riskLevel: RiskLevel;
  explanation: string;
  recommendations: string[];
  analysisSource: "gemini-ai" | "prototype-rules";
  modelUsed?: string;
  fallbackNotice?: string;
  disclaimer: string;
}

export interface HealthStatus {
  ok: boolean;
  geminiConfigured: boolean;
  maptilerConfigured: boolean;
  databaseConnected: boolean;
  storageMode: "local-demo";
}

export interface AuthUser {
  id: string;
  username: string;
}
