import { FloodRecord } from "../types/flood";

export type DrainageCondition = "Clear" | "Blocked" | "Needs Inspection";

export interface DrainageAuditInfo {
  condition: DrainageCondition;
  blockageLocations: string[];
  maintenanceStatus: string;
  recommendations: string[];
}

export interface GeographicalAnalysisInfo {
  coordinatesSummary: string;
  placeScope: string;
  landElevation: string;
  flowDirection: string;
  floodProneLocations: string[];
  drainageSummary: string;
}

export function getDrainageAuditForRecord(
  record: FloodRecord
): DrainageAuditInfo {
  let condition: DrainageCondition = "Clear";
  if (
    record.riskLevel === "High" ||
    record.waterLevel >= 2.5 ||
    record.rainfall >= 100
  ) {
    condition = "Blocked";
  } else if (
    record.riskLevel === "Medium" ||
    record.waterLevel >= 1.2 ||
    record.rainfall >= 45
  ) {
    condition = "Needs Inspection";
  }

  const blockageLocations =
    condition === "Blocked"
      ? [
          `Primary storm culverts & low-lying road underpasses in ${record.location} (Illustrative Demo)`,
          `Roadside catch-basins experiencing high surface runoff (Illustrative Demo)`,
        ]
      : condition === "Needs Inspection"
      ? [
          `Secondary street-corner grates in ${record.location} (Illustrative Demo)`,
          `Drainage outlet junctions prone to leaf and silt accumulation (Illustrative Demo)`,
        ]
      : [
          `No major blockages flagged in illustrative audit for ${record.location} (Demo)`,
        ];

  const maintenanceStatus =
    condition === "Blocked"
      ? "Urgent Clearance & Desilting Recommended (Illustrative Demo)"
      : condition === "Needs Inspection"
      ? "Field Inspection & Debris Check Advised (Illustrative Demo)"
      : "Routine Maintenance Nominal (Illustrative Demo)";

  const recommendationsByCondition: Record<DrainageCondition, string[]> = {
    Blocked: [
      "Dispatch municipal maintenance teams to clear clogged culvert grates and remove silt/plastic debris.",
      "Deploy portable dewatering pumps at low-lying road intersections and underpasses.",
      "Inspect backflow valves and canal outfall gates for obstruction.",
      "Keep roadside stormwater inlets unobstructed ahead of continued rainfall.",
    ],
    "Needs Inspection": [
      "Inspect curbside catch-basins and clear leaves or solid waste before peak downpour.",
      "Verify storm drain flow continuity along low-elevation streets.",
      "Check basement sump pumps and residential rainwater outlets.",
    ],
    Clear: [
      "Continue scheduled sweeping of roadside gutters to prevent sudden grate blockages.",
      "Keep stormwater inlets clear of construction material or household waste.",
      "Re-check drainage capacity if rainfall intensifies above 50 mm.",
    ],
  };

  return {
    condition,
    blockageLocations,
    maintenanceStatus,
    recommendations: recommendationsByCondition[condition],
  };
}

export function getGeographicalAnalysisForRecord(
  record: FloodRecord,
  drainageCondition: DrainageCondition
): GeographicalAnalysisInfo {
  const hasCoords =
    typeof record.latitude === "number" &&
    typeof record.longitude === "number";

  const coordinatesSummary = hasCoords
    ? `${record.latitude!.toFixed(4)}° N, ${record.longitude!.toFixed(4)}° E`
    : "Coordinates not yet geocoded — locate on map to fetch real coordinates";

  const placeScope =
    record.placeType === "state"
      ? "State-level administrative area"
      : record.placeType === "district"
      ? "District-level administrative zone"
      : record.placeType === "city"
      ? "Urban / municipal area"
      : "Submitted geographical location";

  const landElevation =
    "Elevation telemetry not connected (connect an elevation API for exact metres above sea level)";

  const flowDirection =
    "Local terrain slope & drainage outfall direction require a connected DEM/GIS feed (illustrative note only)";

  const floodProneLocations = [
    `Low-lying road depressions & underpasses within ${record.location} (Illustrative Demo)`,
    `Stormwater canal corridors and dense urban junctions in ${record.location} (Illustrative Demo)`,
  ];

  const drainageSummary = `${record.location} (${placeScope}) shows "${drainageCondition}" illustrative drainage condition based on ${record.rainfall} mm rainfall, ${record.waterLevel} m water level, and ${record.weatherCondition.toLowerCase()} weather.`;

  return {
    coordinatesSummary,
    placeScope,
    landElevation,
    flowDirection,
    floodProneLocations,
    drainageSummary,
  };
}
