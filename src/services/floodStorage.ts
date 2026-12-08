import { FloodRecord } from "../types/flood";

const RECORDS_STORAGE_KEY = "urban_flood_demo_records_v1";
const INITIALIZED_FLAG_KEY = "urban_flood_demo_initialized_v1";

export const SAMPLE_DEMO_RECORDS: FloodRecord[] = [
  {
    id: "demo-1",
    location: "Chennai",
    rainfall: 120,
    waterLevel: 3.0,
    weatherCondition: "Heavy Rain",
    timestamp: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    riskLevel: "High",
    explanation:
      "Heavy rainfall of 120 mm paired with a 3.0 m water level during heavy rain conditions indicates high surface runoff and likely waterlogging in low-lying urban zones.",
    recommendations: [
      "Avoid low-lying roads, subways, and waterlogged streets.",
      "Move essential documents, electronics, and vehicles to higher ground.",
      "Keep emergency contact numbers, drinking water, and a flashlight accessible.",
      "Follow official municipal and meteorological bulletins.",
    ],
    analysisSource: "prototype-rules",
  },
  {
    id: "demo-2",
    location: "Kochi",
    rainfall: 64,
    waterLevel: 1.8,
    weatherCondition: "Rainy",
    timestamp: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
    riskLevel: "Medium",
    explanation:
      "Moderate rainfall (64 mm) and a 1.8 m water level under rainy conditions point to rising drainage load that requires ongoing observation.",
    recommendations: [
      "Monitor local street drainage and weather updates closely.",
      "Avoid parking vehicles in basement or low-elevation areas.",
      "Keep storm drain grates clear of loose debris if safe.",
    ],
    analysisSource: "prototype-rules",
  },
  {
    id: "demo-3",
    location: "Bengaluru",
    rainfall: 18,
    waterLevel: 0.7,
    weatherCondition: "Cloudy",
    timestamp: new Date(Date.now() - 1000 * 60 * 310).toISOString(),
    riskLevel: "Low",
    explanation:
      "Light rainfall of 18 mm and a low 0.7 m water level under cloudy skies suggest urban storm drains are operating within normal capacity.",
    recommendations: [
      "Stay updated with local weather forecasts for sudden showers.",
      "Keep stormwater inlets near property free of litter.",
    ],
    analysisSource: "prototype-rules",
  },
  {
    id: "demo-4",
    location: "Mumbai",
    rainfall: 95,
    waterLevel: 2.4,
    weatherCondition: "Heavy Rain",
    timestamp: new Date(Date.now() - 1000 * 60 * 520).toISOString(),
    riskLevel: "High",
    explanation:
      "Sustained 95 mm rainfall combined with a 2.4 m water level during heavy rain increases the chance of localized street flooding and transit delays.",
    recommendations: [
      "Postpone non-essential travel through flood-prone corridors.",
      "Do not walk or drive across moving floodwater.",
      "Monitor official civic emergency advisories.",
    ],
    analysisSource: "prototype-rules",
  },
];

export function loadDemoRecords(): FloodRecord[] {
  try {
    const initialized = window.localStorage.getItem(INITIALIZED_FLAG_KEY);
    const raw = window.localStorage.getItem(RECORDS_STORAGE_KEY);

    if (!initialized) {
      window.localStorage.setItem(
        RECORDS_STORAGE_KEY,
        JSON.stringify(SAMPLE_DEMO_RECORDS)
      );
      window.localStorage.setItem(INITIALIZED_FLAG_KEY, "true");
      return [...SAMPLE_DEMO_RECORDS];
    }

    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FloodRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveDemoRecords(records: FloodRecord[]): void {
  try {
    const compact = records.map((rec) => {
      if (!rec.boundaryGeoJson) return rec;
      const geoSize = JSON.stringify(rec.boundaryGeoJson).length;
      if (geoSize > 24000) {
        const { boundaryGeoJson: _omit, ...rest } = rec;
        return rest;
      }
      return rec;
    });
    window.localStorage.setItem(RECORDS_STORAGE_KEY, JSON.stringify(compact));
    window.localStorage.setItem(INITIALIZED_FLAG_KEY, "true");
  } catch {
    // Ignore quota errors in restricted browser storage environments
  }
}

export function resetDemoSampleRecords(): FloodRecord[] {
  const freshSamples = SAMPLE_DEMO_RECORDS.map((item, idx) => ({
    ...item,
    timestamp: new Date(Date.now() - idx * 1000 * 60 * 95).toISOString(),
  }));
  saveDemoRecords(freshSamples);
  return freshSamples;
}

export function formatRecordDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat("en-IN", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function exportRecordsAsCsv(records: FloodRecord[]): void {
  const headers = [
    "Location",
    "Rainfall (mm)",
    "Water Level (m)",
    "Weather Condition",
    "Date and Time",
    "Estimated Risk Level",
    "Analysis Source",
    "Explanation",
  ];

  const escapeCell = (val: string | number): string => {
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = records.map((r) =>
    [
      r.location,
      r.rainfall,
      r.waterLevel,
      r.weatherCondition,
      formatRecordDateTime(r.timestamp),
      r.riskLevel,
      r.analysisSource === "gemini-ai" ? "Gemini AI" : "Prototype Rules",
      r.explanation,
    ]
      .map(escapeCell)
      .join(",")
  );

  const csvContent = [headers.map(escapeCell).join(","), ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `urban-flood-demo-records-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportRecordsAsJson(records: FloodRecord[]): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    storageMode: "Local Demo Storage (Browser localStorage — No Cloud Database Connected)",
    disclaimer: "Prototype estimates only. Not official flood warnings.",
    recordCount: records.length,
    records,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `urban-flood-demo-records-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
