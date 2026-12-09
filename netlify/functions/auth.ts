interface NetlifyEvent {
  httpMethod?: string;
  path?: string;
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

export async function handler(event: NetlifyEvent): Promise<NetlifyResponse> {
  const method = (event.httpMethod ?? "GET").toUpperCase();
  if (method === "OPTIONS") {
    return {
      statusCode: 204,
      headers: { ...JSON_HEADERS, Allow: "GET, POST, OPTIONS" },
      body: "",
    };
  }

  return {
    statusCode: 503,
    headers: JSON_HEADERS,
    body: JSON.stringify({
      error:
        "Authentication backend storage is unavailable on stateless Netlify hosting without a connected database. Please deploy with a persistent database or run using the Node backend server.",
      storageAvailable: false,
    }),
  };
}
