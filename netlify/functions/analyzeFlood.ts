import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import {
  AnalyzeFloodInput,
  computePrototypeRuleEstimate,
  normalizeRiskLevel,
  validateFloodInput,
} from "../../src/shared/floodAnalysisShared";
import { AnalyzeFloodApiResponse } from "../../src/types/flood";

interface NetlifyEvent {
  httpMethod?: string;
  body?: string | null;
  isBase64Encoded?: boolean;
}

interface NetlifyResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

const JSON_HEADERS: Record<string, string> = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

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
  timeoutMs: number
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error("Gemini AI request timed out."));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function callGeminiModel(
  apiKey: string,
  model: string,
  input: AnalyzeFloodInput
): Promise<AnalyzeFloodApiResponse> {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  const prompt = [
    "Analyze this exact urban flood observation:",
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
          description:
            "Estimated flood risk level. Must be exactly Low, Medium, or High.",
        },
        explanation: {
          type: Type.STRING,
          description:
            "Short, simple 2-3 sentence explanation of the flood risk estimate.",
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
    disclaimer:
      "Prototype AI estimate only — not an official flood warning or live forecast.",
  };
}

export async function handler(event: NetlifyEvent): Promise<NetlifyResponse> {
  const method = (event.httpMethod ?? "GET").toUpperCase();

  if (method === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        ...JSON_HEADERS,
        Allow: "POST, OPTIONS",
      },
      body: "",
    };
  }

  if (method !== "POST") {
    return {
      statusCode: 405,
      headers: {
        ...JSON_HEADERS,
        Allow: "POST, OPTIONS",
      },
      body: JSON.stringify({
        error: "Method not allowed. Send a POST request with flood details.",
      }),
    };
  }

  let parsedBody: unknown;
  try {
    const rawBody = event.body
      ? event.isBase64Encoded
        ? Buffer.from(event.body, "base64").toString("utf8")
        : event.body
      : "{}";
    parsedBody = JSON.parse(rawBody);
  } catch {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({
        error: "Invalid JSON payload. Please submit valid flood details.",
      }),
    };
  }

  const validated = validateFloodInput(parsedBody);
  if (!validated.ok) {
    return {
      statusCode: 400,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: validated.error }),
    };
  }

  const input = validated.data;
  const apiKey = getConfiguredGeminiKey();

  if (!apiKey) {
    return {
      statusCode: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify(
        computePrototypeRuleEstimate(
          input,
          "Gemini AI key (GEMINI_API_KEY) is not configured in Netlify environment variables. Showing clearly labelled prototype rule-based analysis instead of a Gemini AI prediction."
        )
      ),
    };
  }

  // Stay safely under Netlify's 10-second synchronous function timeout limit
  const startedAt = Date.now();
  const attempts: Array<{ model: string; maxMs: number }> = [
    { model: "gemini-4-hydrogen", maxMs: 5200 },
    { model: "gemini-3.1-flash-lite", maxMs: 3000 },
  ];

  let lastError: unknown = null;

  for (const attempt of attempts) {
    const elapsed = Date.now() - startedAt;
    const remainingBudget = 8400 - elapsed;
    if (remainingBudget < 1500) break;

    const timeoutMs = Math.min(attempt.maxMs, remainingBudget);
    try {
      const result = await withTimeout(
        callGeminiModel(apiKey, attempt.model, input),
        timeoutMs
      );
      return {
        statusCode: 200,
        headers: JSON_HEADERS,
        body: JSON.stringify(result),
      };
    } catch (err) {
      lastError = err;
      console.warn(
        `[Netlify analyzeFlood] Model ${attempt.model} failed:`,
        extractReadableErrorMessage(err)
      );
    }
  }

  const reason = extractReadableErrorMessage(lastError);
  return {
    statusCode: 200,
    headers: JSON_HEADERS,
    body: JSON.stringify(
      computePrototypeRuleEstimate(
        input,
        `Gemini AI is currently unavailable (${reason}). Showing clearly labelled prototype rule-based analysis instead of a Gemini AI prediction.`
      )
    ),
  };
}
