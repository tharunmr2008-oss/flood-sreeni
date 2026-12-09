interface NetlifyResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

function hasConfiguredGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(
    key &&
      key !== "MY_GEMINI_API_KEY" &&
      key !== "YOUR_GEMINI_API_KEY"
  );
}

function hasConfiguredMaptilerKey(): boolean {
  const key =
    process.env.MAPTILER_API_KEY?.trim() ||
    process.env.GEOCODING_API_KEY?.trim();
  return Boolean(
    key &&
      key !== "MY_MAPTILER_API_KEY" &&
      key !== "YOUR_MAPTILER_API_KEY" &&
      key !== "MY_GEOCODING_API_KEY"
  );
}

export async function handler(): Promise<NetlifyResponse> {
  return {
    statusCode: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
    body: JSON.stringify({
      ok: true,
      geminiConfigured: hasConfiguredGeminiKey(),
      maptilerConfigured: hasConfiguredMaptilerKey(),
      databaseConnected: false,
      storageMode: "local-demo",
    }),
  };
}
