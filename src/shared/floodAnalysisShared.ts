import {
  AnalyzeFloodApiResponse,
  RiskLevel,
  WEATHER_CONDITIONS,
  WeatherCondition,
} from "../types/flood";

export interface AnalyzeFloodInput {
  location: string;
  rainfall: number;
  waterLevel: number;
  weatherCondition: WeatherCondition;
  timestamp?: string;
}

export function normalizeRiskLevel(value: unknown): RiskLevel {
  if (typeof value === "string") {
    const lower = value.trim().toLowerCase();
    if (lower === "high") return "High";
    if (lower === "medium") return "Medium";
    if (lower === "low") return "Low";
  }
  return "Medium";
}

export function validateFloodInput(
  raw: unknown
): { ok: true; data: AnalyzeFloodInput } | { ok: false; error: string } {
  const body = (raw ?? {}) as Record<string, unknown>;

  const location = typeof body.location === "string" ? body.location.trim() : "";
  const rainfall =
    typeof body.rainfall === "number" ? body.rainfall : Number(body.rainfall);
  const waterLevel =
    typeof body.waterLevel === "number"
      ? body.waterLevel
      : Number(body.waterLevel);
  const weatherCondition = body.weatherCondition;
  const timestamp =
    typeof body.timestamp === "string" ? body.timestamp : undefined;

  if (!location || location.length > 120) {
    return {
      ok: false,
      error: "Please enter a valid location name (1–120 characters).",
    };
  }

  if (!Number.isFinite(rainfall) || rainfall < 0 || rainfall > 5000) {
    return {
      ok: false,
      error: "Rainfall must be a valid number between 0 and 5000 mm.",
    };
  }

  if (!Number.isFinite(waterLevel) || waterLevel < 0 || waterLevel > 100) {
    return {
      ok: false,
      error: "Water level must be a valid number between 0 and 100 metres.",
    };
  }

  if (
    typeof weatherCondition !== "string" ||
    !(WEATHER_CONDITIONS as readonly string[]).includes(weatherCondition)
  ) {
    return {
      ok: false,
      error: "Weather condition must be Clear, Cloudy, Rainy, or Heavy Rain.",
    };
  }

  return {
    ok: true,
    data: {
      location,
      rainfall,
      waterLevel,
      weatherCondition: weatherCondition as WeatherCondition,
      timestamp,
    },
  };
}

export function computePrototypeRuleEstimate(
  input: AnalyzeFloodInput,
  fallbackNotice: string
): AnalyzeFloodApiResponse {
  const { location, rainfall, waterLevel, weatherCondition } = input;
  let score = 0;

  if (rainfall >= 100) score += 2;
  else if (rainfall >= 40) score += 1;

  if (waterLevel >= 2.5) score += 2;
  else if (waterLevel >= 1.2) score += 1;

  if (weatherCondition === "Heavy Rain") score += 2;
  else if (weatherCondition === "Rainy") score += 1;

  let riskLevel: RiskLevel = "Low";
  if (score >= 4 || waterLevel >= 3 || rainfall >= 120) {
    riskLevel = "High";
  } else if (score >= 2 || waterLevel >= 1.5 || rainfall >= 50) {
    riskLevel = "Medium";
  }

  const explanationByRisk: Record<RiskLevel, string> = {
    High: `For ${location}, ${rainfall} mm of rainfall and a ${waterLevel} m water level during ${weatherCondition} weather indicate high surface runoff and elevated flood risk.`,
    Medium: `For ${location}, ${rainfall} mm of rainfall and a ${waterLevel} m water level under ${weatherCondition} conditions indicate moderate water accumulation that should be monitored.`,
    Low: `For ${location}, ${rainfall} mm of rainfall and a ${waterLevel} m water level under ${weatherCondition} conditions indicate low immediate flood risk with manageable runoff.`,
  };

  const recommendationsByRisk: Record<RiskLevel, string[]> = {
    High: [
      "Avoid low-lying roads, underpasses, and flooded walkways.",
      "Move important documents, electronics, and vehicles to higher ground.",
      "Keep an emergency kit, flashlight, and drinking water ready.",
      "Follow local municipal and meteorological advisories closely.",
    ],
    Medium: [
      "Monitor local weather updates and drainage conditions in your neighborhood.",
      "Avoid parking vehicles in basement garages or flood-prone streets.",
      "Clear household gutters and nearby storm drain grates if safe to do so.",
    ],
    Low: [
      "Stay aware of changing weather forecasts over the next 24 hours.",
      "Keep emergency contact numbers accessible as a standard precaution.",
      "Avoid dumping debris near stormwater drains.",
    ],
  };

  return {
    riskLevel,
    explanation: explanationByRisk[riskLevel],
    recommendations: recommendationsByRisk[riskLevel],
    analysisSource: "prototype-rules",
    fallbackNotice,
    disclaimer:
      "Prototype rule-based estimate only — not an official flood warning or Gemini AI prediction.",
  };
}
