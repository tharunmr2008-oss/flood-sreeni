import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Compass,
  Info,
  Loader2,
  MapPin,
  Minus,
  Mountain,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Waves,
  Wrench,
} from "lucide-react";
import {
  FloodRecord,
  GeocodedLocationResult,
  HealthStatus,
  RiskLevel,
} from "../types/flood";
import { formatRecordDateTime } from "../services/floodStorage";
import { geocodeLocationSafely } from "../services/geocodeClient";
import {
  DrainageCondition,
  getDrainageAuditForRecord,
  getGeographicalAnalysisForRecord,
} from "../services/mappingDemoData";
import { RiskBadge } from "./RiskBadge";

interface FloodRiskMappingViewProps {
  records: FloodRecord[];
  selectedRecord: FloodRecord | null;
  onSelectRecord: (record: FloodRecord) => void;
  onUpdateRecordGeocode: (
    recordId: string,
    geo: GeocodedLocationResult
  ) => void;
  onGoToInput: () => void;
  health: HealthStatus | null;
  lastGeocodeError: string | null;
}

type ZoneFilter = "All" | RiskLevel;

const INDIA_DEFAULT_CENTER: [number, number] = [20.5937, 78.9629];
const INDIA_DEFAULT_ZOOM = 5;

const RISK_MARKER_COLORS: Record<
  RiskLevel,
  { stroke: string; fill: string; zoneFill: string }
> = {
  Low: {
    stroke: "#22C55E",
    fill: "#4ADE80",
    zoneFill: "#22C55E",
  },
  Medium: {
    stroke: "#EAB308",
    fill: "#FACC15",
    zoneFill: "#FACC15",
  },
  High: {
    stroke: "#DC2626",
    fill: "#EF4444",
    zoneFill: "#EF4444",
  },
};

function DrainageConditionBadge({
  condition,
}: {
  condition: DrainageCondition;
}) {
  const styles: Record<DrainageCondition, string> = {
    Clear: "bg-emerald-950/70 text-emerald-300 border-emerald-400/35",
    "Needs Inspection": "bg-yellow-950/70 text-yellow-300 border-yellow-400/40",
    Blocked: "bg-red-950/70 text-red-300 border-red-400/45",
  };

  const Icon =
    condition === "Blocked"
      ? ShieldAlert
      : condition === "Needs Inspection"
      ? AlertTriangle
      : CheckCircle2;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${styles[condition]}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{condition}</span>
    </span>
  );
}

function buildPopupElement(record: FloodRecord): HTMLElement {
  const container = document.createElement("div");
  container.className = "space-y-1.5 text-xs min-w-[190px]";

  const title = document.createElement("div");
  title.className = "font-bold text-sm text-white";
  title.textContent = record.location;
  container.appendChild(title);

  if (record.resolvedDisplayName) {
    const sub = document.createElement("div");
    sub.className = "text-[11px] text-slate-400 leading-snug";
    sub.textContent = record.resolvedDisplayName;
    container.appendChild(sub);
  }

  const metrics = document.createElement("div");
  metrics.className = "pt-1 border-t border-slate-700/70 space-y-0.5 text-slate-200";

  const addLine = (label: string, value: string) => {
    const row = document.createElement("div");
    const strong = document.createElement("span");
    strong.className = "text-slate-400";
    strong.textContent = `${label}: `;
    const val = document.createElement("span");
    val.className = "font-mono font-semibold";
    val.textContent = value;
    row.appendChild(strong);
    row.appendChild(val);
    metrics.appendChild(row);
  };

  addLine("Estimated Risk", `${record.riskLevel} (Prototype)`);
  addLine("Rainfall", `${record.rainfall} mm`);
  addLine("Water Level", `${record.waterLevel} m`);
  addLine("Weather", record.weatherCondition);
  if (
    typeof record.latitude === "number" &&
    typeof record.longitude === "number"
  ) {
    addLine(
      "Coordinates",
      `${record.latitude.toFixed(4)}, ${record.longitude.toFixed(4)}`
    );
  }

  container.appendChild(metrics);
  return container;
}

function buildSearchPopupElement(geo: GeocodedLocationResult): HTMLElement {
  const container = document.createElement("div");
  container.className = "space-y-1 text-xs min-w-[190px]";

  const title = document.createElement("div");
  title.className = "font-bold text-sm text-cyan-300";
  title.textContent = geo.query;
  container.appendChild(title);

  const addr = document.createElement("div");
  addr.className = "text-[11px] text-slate-300 leading-snug";
  addr.textContent = geo.displayName;
  container.appendChild(addr);

  const coords = document.createElement("div");
  coords.className = "pt-1 font-mono text-[11px] text-slate-400";
  coords.textContent = `${geo.latitude.toFixed(4)}, ${geo.longitude.toFixed(4)} (${geo.placeType})`;
  container.appendChild(coords);

  return container;
}

function getTargetMaxZoom(placeType?: string): number {
  if (placeType === "state") return 7;
  if (placeType === "district") return 10;
  if (placeType === "city") return 12;
  return 11;
}

export function FloodRiskMappingView({
  records,
  selectedRecord,
  onSelectRecord,
  onUpdateRecordGeocode,
  onGoToInput,
  health,
  lastGeocodeError,
}: FloodRiskMappingViewProps) {
  const [zoneFilter, setZoneFilter] = useState<ZoneFilter>("All");
  const [searchInput, setSearchInput] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [mapError, setMapError] = useState<string | null>(lastGeocodeError);
  const [searchedGeo, setSearchedGeo] = useState<GeocodedLocationResult | null>(
    null
  );

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    setMapError(lastGeocodeError);
  }, [lastGeocodeError]);

  const geocodedRecords = useMemo(
    () =>
      records.filter(
        (r) =>
          typeof r.latitude === "number" &&
          Number.isFinite(r.latitude) &&
          typeof r.longitude === "number" &&
          Number.isFinite(r.longitude)
      ),
    [records]
  );

  const filteredGeocodedRecords = useMemo(() => {
    if (zoneFilter === "All") return geocodedRecords;
    return geocodedRecords.filter((r) => r.riskLevel === zoneFilter);
  }, [geocodedRecords, zoneFilter]);

  const activeRecord = useMemo(() => {
    if (selectedRecord) return selectedRecord;
    return geocodedRecords[0] ?? records[0] ?? null;
  }, [selectedRecord, geocodedRecords, records]);

  const drainageAudit = useMemo(
    () => (activeRecord ? getDrainageAuditForRecord(activeRecord) : null),
    [activeRecord]
  );

  const geoAnalysis = useMemo(
    () =>
      activeRecord && drainageAudit
        ? getGeographicalAnalysisForRecord(activeRecord, drainageAudit.condition)
        : null,
    [activeRecord, drainageAudit]
  );

  // Initialize Leaflet map with real OpenStreetMap tiles
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: INDIA_DEFAULT_CENTER,
      zoom: INDIA_DEFAULT_ZOOM,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layersGroupRef.current = group;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      layersGroupRef.current = null;
    };
  }, []);

  // Render dynamic markers, boundaries, and focus map on active location
  useEffect(() => {
    const map = mapRef.current;
    const group = layersGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    // Render administrative boundary if available on active record or searched location
    const boundarySource =
      searchedGeo?.boundaryGeoJson ??
      (activeRecord &&
      typeof activeRecord.latitude === "number" &&
      activeRecord.boundaryGeoJson
        ? activeRecord.boundaryGeoJson
        : undefined);

    if (boundarySource) {
      const boundaryColor =
        searchedGeo && !activeRecord
          ? "#22D3EE"
          : activeRecord
          ? RISK_MARKER_COLORS[activeRecord.riskLevel].stroke
          : "#22D3EE";

      try {
        L.geoJSON(
          {
            type: "Feature",
            properties: {},
            geometry: boundarySource,
          } as GeoJSON.GeoJsonObject,
          {
            style: {
              color: boundaryColor,
              weight: 2,
              opacity: 0.9,
              fillColor: boundaryColor,
              fillOpacity: 0.12,
            },
          }
        ).addTo(group);
      } catch {
        // Ignore malformed GeoJSON geometries cleanly
      }
    }

    // Render markers ONLY for submitted flood records with real geocoded coordinates
    filteredGeocodedRecords.forEach((rec) => {
      const lat = rec.latitude!;
      const lng = rec.longitude!;
      const palette = RISK_MARKER_COLORS[rec.riskLevel];
      const isSelected = activeRecord?.id === rec.id && !searchedGeo;

      if (isSelected) {
        L.circle([lat, lng], {
          radius: rec.placeType === "state" ? 35000 : rec.placeType === "district" ? 14000 : 4500,
          color: palette.stroke,
          weight: 1.5,
          fillColor: palette.zoneFill,
          fillOpacity: 0.16,
        }).addTo(group);
      }

      const marker = L.circleMarker([lat, lng], {
        radius: isSelected ? 10 : 8,
        color: "#040B1A",
        weight: 2,
        fillColor: palette.fill,
        fillOpacity: 0.95,
      }).addTo(group);

      marker.bindPopup(buildPopupElement(rec));
      marker.on("click", () => {
        setSearchedGeo(null);
        onSelectRecord(rec);
      });

      if (isSelected) {
        marker.openPopup();
      }
    });

    // If user searched a place directly on the map that does not match an active record, show cyan search marker
    if (searchedGeo) {
      const searchMarker = L.circleMarker(
        [searchedGeo.latitude, searchedGeo.longitude],
        {
          radius: 9,
          color: "#040B1A",
          weight: 2,
          fillColor: "#22D3EE",
          fillOpacity: 0.95,
        }
      ).addTo(group);

      searchMarker.bindPopup(buildSearchPopupElement(searchedGeo));
      searchMarker.openPopup();

      if (searchedGeo.boundingBox) {
        const [south, west, north, east] = searchedGeo.boundingBox;
        map.fitBounds(
          [
            [south, west],
            [north, east],
          ],
          {
            padding: [28, 28],
            maxZoom: getTargetMaxZoom(searchedGeo.placeType),
            animate: true,
          }
        );
      } else {
        map.flyTo(
          [searchedGeo.latitude, searchedGeo.longitude],
          getTargetMaxZoom(searchedGeo.placeType),
          { duration: 0.7 }
        );
      }
      return;
    }

    // Move map to active geocoded flood record automatically
    if (
      activeRecord &&
      typeof activeRecord.latitude === "number" &&
      typeof activeRecord.longitude === "number"
    ) {
      if (activeRecord.boundingBox) {
        const [south, west, north, east] = activeRecord.boundingBox;
        map.fitBounds(
          [
            [south, west],
            [north, east],
          ],
          {
            padding: [28, 28],
            maxZoom: getTargetMaxZoom(activeRecord.placeType),
            animate: true,
          }
        );
      } else {
        map.flyTo(
          [activeRecord.latitude, activeRecord.longitude],
          getTargetMaxZoom(activeRecord.placeType),
          { duration: 0.7 }
        );
      }
    }
  }, [filteredGeocodedRecords, activeRecord, searchedGeo, onSelectRecord]);

  const geocodePlace = async (query: string): Promise<GeocodedLocationResult> => {
    return geocodeLocationSafely(query);
  };

  const handleMapSearch = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) {
      setMapError("Please enter a city, district, or state name to search.");
      return;
    }

    setIsSearching(true);
    setMapError(null);

    try {
      const geo = await geocodePlace(trimmed);

      const matchingRecord = records.find(
        (r) => r.location.trim().toLowerCase() === trimmed.toLowerCase()
      );

      if (matchingRecord) {
        onUpdateRecordGeocode(matchingRecord.id, geo);
        onSelectRecord({
          ...matchingRecord,
          latitude: geo.latitude,
          longitude: geo.longitude,
          boundingBox: geo.boundingBox,
          placeType: geo.placeType,
          resolvedDisplayName: geo.displayName,
          boundaryGeoJson: geo.boundaryGeoJson,
          geocodingProvider: geo.provider,
        });
        setSearchedGeo(null);
      } else {
        setSearchedGeo(geo);
      }
    } catch (err: unknown) {
      setMapError(
        err instanceof Error
          ? err.message
          : `Failed to locate "${trimmed}".`
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleLocateExistingRecord = async (record: FloodRecord) => {
    setIsSearching(true);
    setMapError(null);
    setSearchedGeo(null);

    try {
      const geo = await geocodePlace(record.location);
      onUpdateRecordGeocode(record.id, geo);
      onSelectRecord({
        ...record,
        latitude: geo.latitude,
        longitude: geo.longitude,
        boundingBox: geo.boundingBox,
        placeType: geo.placeType,
        resolvedDisplayName: geo.displayName,
        boundaryGeoJson: geo.boundaryGeoJson,
        geocodingProvider: geo.provider,
      });
    } catch (err: unknown) {
      setMapError(
        err instanceof Error
          ? err.message
          : `Failed to locate "${record.location}".`
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleResetView = () => {
    setSearchedGeo(null);
    setZoneFilter("All");
    const map = mapRef.current;
    if (!map) return;

    if (geocodedRecords.length > 1) {
      const bounds = L.latLngBounds(
        geocodedRecords.map((r) => [r.latitude!, r.longitude!] as [number, number])
      );
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 10 });
    } else if (
      geocodedRecords.length === 1 &&
      typeof geocodedRecords[0].latitude === "number"
    ) {
      map.flyTo(
        [geocodedRecords[0].latitude!, geocodedRecords[0].longitude!],
        getTargetMaxZoom(geocodedRecords[0].placeType)
      );
    } else {
      map.setView(INDIA_DEFAULT_CENTER, INDIA_DEFAULT_ZOOM);
    }
  };

  const activeMissingCoords =
    activeRecord &&
    (typeof activeRecord.latitude !== "number" ||
      typeof activeRecord.longitude !== "number");

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Geocoding Provider & Prototype Notice */}
      <div className="rounded-2xl border border-cyan-400/25 bg-slate-900/75 backdrop-blur-md p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <Info
            className="h-5 w-5 text-cyan-300 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="text-xs sm:text-sm text-slate-300">
            <strong className="text-white">
              Real OpenStreetMap + Dynamic Geocoding:
            </strong>{" "}
            {activeRecord?.geocodingProvider === "openstreetmap-nominatim" ||
            !health?.maptilerConfigured
              ? "Using live OpenStreetMap Nominatim geocoding."
              : "MapTiler Geocoding API is active (with automatic OpenStreetMap Nominatim fallback)."}{" "}
            Flood-risk levels and drainage audit notes are prototype estimates
            unless real flood telemetry is connected.
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToInput}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:brightness-105 transition-all whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Enter New Flood Record</span>
        </button>
      </div>

      {/* Location Search & Risk Filter Bar */}
      <div className="glass-panel rounded-2xl p-4 sm:p-5 space-y-3">
        <form
          onSubmit={handleMapSearch}
          className="flex flex-col md:flex-row items-stretch md:items-center gap-3"
        >
          <div className="relative flex-1">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Indian city, district, or state (e.g., Chennai, Madurai, Coimbatore, Tamil Nadu)"
              aria-label="Search city, district, or state on map"
              className="w-full min-h-[44px] rounded-xl border border-cyan-400/25 bg-slate-950/75 pl-10 pr-4 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
            />
          </div>

          <button
            type="submit"
            disabled={isSearching}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:brightness-105 disabled:opacity-60 transition-all whitespace-nowrap shrink-0"
          >
            {isSearching ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Locating...</span>
              </>
            ) : (
              <>
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span>Locate on Map</span>
              </>
            )}
          </button>

          <div
            role="group"
            aria-label="Filter map markers by flood risk"
            className="inline-flex items-center gap-1 p-1 bg-slate-950/75 border border-cyan-400/15 rounded-xl self-start md:self-auto"
          >
            {(["All", "High", "Medium", "Low"] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setZoneFilter(level)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  zoneFilter === level
                    ? "bg-cyan-400/20 text-cyan-200 border border-cyan-400/35"
                    : "text-slate-400 hover:text-white border border-transparent"
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </form>

        {mapError && (
          <div
            role="alert"
            className="rounded-xl border border-red-400/40 bg-red-950/60 px-4 py-3 text-sm text-red-100 flex items-start gap-2.5"
          >
            <AlertCircle
              className="h-4 w-4 text-red-300 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{mapError}</span>
          </div>
        )}
      </div>

      {/* Real Leaflet OpenStreetMap + Selected Location Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section
          aria-labelledby="flood-risk-map-heading"
          className="lg:col-span-8 glass-panel rounded-2xl p-5 sm:p-6 flex flex-col"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2
                id="flood-risk-map-heading"
                className="text-lg font-bold text-white"
              >
                Live Geographical Flood Risk Map
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                OpenStreetMap streets, districts, and states with dynamic
                coordinate markers for geocoded flood records.
              </p>
            </div>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              {filteredGeocodedRecords.length} geocoded{" "}
              {filteredGeocodedRecords.length === 1 ? "marker" : "markers"}
            </span>
          </div>

          <div className="relative rounded-xl border border-cyan-400/20 overflow-hidden flex-1 min-h-[380px]">
            {/* Map Zoom & Reset Controls */}
            <div className="absolute top-3 right-3 z-[400] flex items-center gap-1.5 bg-slate-950/90 backdrop-blur-md border border-cyan-400/25 rounded-xl p-1 shadow-lg">
              <button
                type="button"
                onClick={() => mapRef.current?.zoomIn()}
                aria-label="Zoom in map"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-200 hover:bg-slate-800 hover:text-cyan-300 transition-colors"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => mapRef.current?.zoomOut()}
                aria-label="Zoom out map"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-200 hover:bg-slate-800 hover:text-cyan-300 transition-colors"
              >
                <Minus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                aria-label="Reset map view"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-200 hover:bg-slate-800 hover:text-cyan-300 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <div
              ref={mapContainerRef}
              className="w-full h-[380px] sm:h-[430px] z-0"
              aria-label="Interactive OpenStreetMap displaying flood risk markers"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-cyan-400/15 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                Green: Low Risk
              </span>
              <span className="inline-flex items-center gap-1.5 text-yellow-300 font-medium">
                <span className="h-2.5 w-2.5 rounded-full bg-yellow-400" />
                Yellow: Medium Risk
              </span>
              <span className="inline-flex items-center gap-1.5 text-red-300 font-medium">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                Red: High Risk
              </span>
            </div>

            <span className="text-slate-400">
              Map tiles &copy; OpenStreetMap contributors
            </span>
          </div>
        </section>

        {/* Selected Location Inspector */}
        <aside
          aria-labelledby="selected-zone-heading"
          className="lg:col-span-4 glass-panel rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="selected-zone-heading"
                className="text-base font-bold text-white"
              >
                Location &amp; Risk Details
              </h2>
              {!searchedGeo && activeRecord && (
                <RiskBadge level={activeRecord.riskLevel} />
              )}
            </div>

            {records.length > 0 && (
              <div>
                <label
                  htmlFor="map-record-select"
                  className="block text-xs font-medium text-slate-400 mb-1.5"
                >
                  Submitted Flood Records
                </label>
                <select
                  id="map-record-select"
                  value={activeRecord?.id ?? ""}
                  onChange={(e) => {
                    const found = records.find((r) => r.id === e.target.value);
                    if (found) {
                      setSearchedGeo(null);
                      onSelectRecord(found);
                      if (
                        typeof found.latitude !== "number" ||
                        typeof found.longitude !== "number"
                      ) {
                        void handleLocateExistingRecord(found);
                      }
                    }
                  }}
                  className="w-full min-h-[42px] rounded-xl border border-cyan-400/25 bg-slate-950/75 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
                >
                  {records.map((rec) => (
                    <option
                      key={rec.id}
                      value={rec.id}
                      className="bg-slate-950"
                    >
                      {rec.location} ({rec.riskLevel} Risk
                      {typeof rec.latitude === "number" ? " · Mapped" : ""})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {searchedGeo ? (
              <div className="rounded-xl border border-cyan-400/30 bg-slate-950/60 p-4 space-y-2.5">
                <p className="text-xs font-semibold text-cyan-300">
                  Geocoded Location Preview ({searchedGeo.placeType})
                </p>
                <p className="text-lg font-bold text-white">
                  {searchedGeo.query}
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {searchedGeo.displayName}
                </p>
                <p className="text-xs font-mono tabular-nums text-cyan-200 pt-1">
                  Lat: {searchedGeo.latitude.toFixed(5)} · Lng:{" "}
                  {searchedGeo.longitude.toFixed(5)}
                </p>
                <p className="text-xs text-slate-400 pt-1">
                  No flood submission is saved for this place yet. Enter flood
                  details on the Dashboard to estimate risk and add a marker.
                </p>
                <button
                  type="button"
                  onClick={onGoToInput}
                  className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:brightness-105 transition-all"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Submit Flood Data for {searchedGeo.query}</span>
                </button>
              </div>
            ) : activeRecord ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-cyan-400/15 bg-slate-950/55 p-4">
                  <p className="text-xl font-bold text-white">
                    {activeRecord.location}
                  </p>
                  {activeRecord.resolvedDisplayName && (
                    <p className="text-xs text-slate-400 mt-1 leading-snug">
                      {activeRecord.resolvedDisplayName}
                    </p>
                  )}
                  <p className="text-xs font-mono tabular-nums text-slate-400 mt-1.5">
                    {formatRecordDateTime(activeRecord.timestamp)}
                  </p>

                  {typeof activeRecord.latitude === "number" &&
                  typeof activeRecord.longitude === "number" ? (
                    <p className="text-xs font-mono tabular-nums text-cyan-300 mt-2">
                      {activeRecord.latitude.toFixed(5)}° N,{" "}
                      {activeRecord.longitude.toFixed(5)}° E
                      {activeRecord.placeType
                        ? ` · ${activeRecord.placeType}`
                        : ""}
                    </p>
                  ) : (
                    <div className="mt-3">
                      <p className="text-xs text-amber-300 mb-2">
                        This record does not have geocoded coordinates yet.
                      </p>
                      <button
                        type="button"
                        disabled={isSearching}
                        onClick={() => handleLocateExistingRecord(activeRecord)}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/35 bg-slate-900 px-3 py-2 text-xs font-semibold text-cyan-200 hover:border-cyan-400 transition-colors"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>Geocode &amp; Locate on Map</span>
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-cyan-400/10 text-xs">
                    <div>
                      <p className="text-slate-400">Rainfall</p>
                      <p className="font-mono tabular-nums font-semibold text-cyan-300 mt-0.5">
                        {activeRecord.rainfall} mm
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Water Level</p>
                      <p className="font-mono tabular-nums font-semibold text-teal-300 mt-0.5">
                        {activeRecord.waterLevel} m
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Weather</p>
                      <p className="font-semibold text-white truncate mt-0.5">
                        {activeRecord.weatherCondition}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-slate-300 mb-1">
                    Estimated Risk Summary
                  </p>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {activeRecord.explanation}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-cyan-400/25 bg-slate-950/40 p-5 text-center text-sm text-slate-400">
                Submit a flood observation on the Dashboard or search any
                Indian city, district, or state above.
              </div>
            )}
          </div>

          <p className="text-xs text-slate-400 pt-3 border-t border-cyan-400/15">
            {activeMissingCoords
              ? "Select 'Geocode & Locate on Map' to fetch real coordinates for this older record."
              : "Coordinates come from real geocoding; flood risk remains a prototype estimate."}
          </p>
        </aside>
      </div>

      {/* Drainage Audit & Geographical Analysis */}
      {activeRecord && drainageAudit && geoAnalysis && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section
            aria-labelledby="drainage-audit-heading"
            data-cursor-interactive="true"
            className="glass-panel rounded-2xl p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="drainage-audit-heading"
                  className="text-lg font-bold text-white flex items-center gap-2"
                >
                  <Wrench className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  <span>Drainage Audit — {activeRecord.location}</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Illustrative drainage assessment (demo audit, not live sensor
                  telemetry)
                </p>
              </div>
              <DrainageConditionBadge condition={drainageAudit.condition} />
            </div>

            <div className="rounded-xl border border-cyan-400/15 bg-slate-950/55 p-4 space-y-3">
              <div>
                <p className="text-xs text-slate-400">Maintenance Status</p>
                <p className="text-sm font-semibold text-white mt-0.5">
                  {drainageAudit.maintenanceStatus}
                </p>
              </div>
              <div className="pt-2 border-t border-cyan-400/10">
                <p className="text-xs text-slate-400 mb-1.5">
                  Possible Drainage Blockage Locations
                </p>
                <ul className="space-y-1.5">
                  {drainageAudit.blockageLocations.map((spot, idx) => (
                    <li
                      key={idx}
                      className="text-sm text-slate-200 flex items-start gap-2"
                    >
                      <span
                        className="mt-1.5 h-1.5 w-1.5 rounded-full bg-cyan-400 shrink-0"
                        aria-hidden="true"
                      />
                      <span>{spot}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white mb-2">
                Recommendations for Improving Drainage
              </h3>
              <ul className="space-y-2">
                {drainageAudit.recommendations.map((rec, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-sm text-slate-300"
                  >
                    <Check
                      className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section
            aria-labelledby="geographical-analysis-heading"
            data-cursor-interactive="true"
            className="glass-panel rounded-2xl p-6 space-y-5"
          >
            <div>
              <h2
                id="geographical-analysis-heading"
                className="text-lg font-bold text-white flex items-center gap-2"
              >
                <Compass className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <span>Geographical Analysis — {activeRecord.location}</span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Real geocoded coordinates paired with illustrative terrain notes
              </p>
            </div>

            <div className="rounded-xl border border-cyan-400/15 bg-slate-950/55 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <p className="text-xs text-slate-400">
                  Geocoded Coordinates ({geoAnalysis.placeScope})
                </p>
                <p className="text-sm font-mono tabular-nums font-semibold text-cyan-300 mt-0.5">
                  {geoAnalysis.coordinatesSummary}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="rounded-xl border border-cyan-400/15 bg-slate-950/55 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300 mb-1">
                  <Mountain className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Land Elevation</span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {geoAnalysis.landElevation}
                </p>
              </div>

              <div className="rounded-xl border border-cyan-400/15 bg-slate-950/55 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300 mb-1">
                  <Waves className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Water Flow Direction</span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {geoAnalysis.flowDirection}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-cyan-400/15 bg-slate-950/55 p-4">
              <p className="text-xs font-semibold text-slate-300 mb-2">
                Flood-Prone Locations (Illustrative Demo)
              </p>
              <ul className="space-y-1.5">
                {geoAnalysis.floodProneLocations.map((loc, idx) => (
                  <li
                    key={idx}
                    className="text-sm text-slate-200 flex items-start gap-2"
                  >
                    <MapPin
                      className="h-3.5 w-3.5 text-cyan-400 shrink-0 mt-1"
                      aria-hidden="true"
                    />
                    <span>{loc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-cyan-400/15 bg-slate-950/45 p-4">
              <p className="text-xs font-semibold text-slate-300 mb-1">
                Drainage Conditions Summary
              </p>
              <p className="text-sm text-slate-300 leading-relaxed">
                {geoAnalysis.drainageSummary}
              </p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
