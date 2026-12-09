import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Loader2, Menu, X } from "lucide-react";
import {
  AnalyzeFloodApiResponse,
  AuthUser,
  FloodRecord,
  GeocodedLocationResult,
  HealthStatus,
  NavSection,
  WeatherCondition,
} from "./types/flood";
import {
  loadDemoRecords,
  resetDemoSampleRecords,
  saveDemoRecords,
} from "./services/floodStorage";
import { geocodeLocationSafely } from "./services/geocodeClient";
import { computePrototypeRuleEstimate } from "./shared/floodAnalysisShared";
import { fetchAuthSession, logoutSession } from "./services/authClient";
import { CustomCursor } from "./components/CustomCursor";
import { FloodBackdrop } from "./components/FloodBackdrop";
import { AuthPage } from "./components/AuthPage";
import { LandingPage } from "./components/LandingPage";
import { Sidebar } from "./components/Sidebar";
import { FloodInputCard } from "./components/FloodInputCard";
import { RiskAnalysisResultCard } from "./components/RiskAnalysisResultCard";
import { RecordsTable } from "./components/RecordsTable";
import { RiskBadge } from "./components/RiskBadge";
import {
  AlertsView,
  FloodMonitoringView,
  ReportsView,
  RiskAnalysisView,
} from "./components/Views";
import { FloodRiskMappingView } from "./components/FloodRiskMappingView";

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: "Dashboard",
  monitoring: "Flood Monitoring",
  "risk-mapping": "Flood Risk Mapping",
  "risk-analysis": "Risk Analysis",
  alerts: "Alerts",
  reports: "Reports",
};

export default function App() {
  const [authChecking, setAuthChecking] = useState(true);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authStorageAvailable, setAuthStorageAvailable] = useState(true);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [loginSuccessBanner, setLoginSuccessBanner] = useState<string | null>(
    null
  );

  const [viewMode, setViewMode] = useState<"landing" | "dashboard">(
    "dashboard"
  );
  const [activeSection, setActiveSection] = useState<NavSection>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [records, setRecords] = useState<FloodRecord[]>(() => loadDemoRecords());
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(
    () => records[0]?.id ?? null
  );

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [lastGeocodeError, setLastGeocodeError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  useEffect(() => {
    let active = true;
    const initSession = async () => {
      const session = await fetchAuthSession();
      if (!active) return;
      setAuthStorageAvailable(session.storageAvailable);
      if (session.authenticated && session.user) {
        setAuthUser(session.user);
        setViewMode("dashboard");
      } else {
        setAuthUser(null);
      }
      setAuthChecking(false);
    };
    void initSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadHealth = async () => {
      for (const endpoint of ["/.netlify/functions/health", "/api/health"]) {
        try {
          const res = await fetch(endpoint, {
            headers: { Accept: "application/json" },
          });
          if (!res.ok) continue;
          const raw = await res.text();
          if (raw.trimStart().startsWith("<")) continue;
          const data = JSON.parse(raw) as HealthStatus;
          if (active && data && typeof data.ok === "boolean") {
            setHealth(data);
            return;
          }
        } catch {
          // Try next endpoint
        }
      }
    };
    void loadHealth();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    saveDemoRecords(records);
  }, [records]);

  const latestRecord = records[0] ?? null;
  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedRecordId) ?? latestRecord,
    [records, selectedRecordId, latestRecord]
  );

  const elevatedAlertCount = useMemo(
    () =>
      records.filter((r) => r.riskLevel === "High" || r.riskLevel === "Medium")
        .length,
    [records]
  );

  const handleLoginSuccess = (user: AuthUser, message: string) => {
    setAuthUser(user);
    setAuthNotice(null);
    setLoginSuccessBanner(message);
    setActiveSection("dashboard");
    setViewMode("dashboard");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLogout = async () => {
    await logoutSession();
    setAuthUser(null);
    setLoginSuccessBanner(null);
    setMobileMenuOpen(false);
    setAuthNotice("You have been logged out.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOpenDashboard = (section: NavSection = "dashboard") => {
    if (!authUser) {
      setAuthNotice("Please log in to access the flood management dashboard.");
      return;
    }
    setActiveSection(section);
    setViewMode("dashboard");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToLanding = () => {
    setViewMode("landing");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleUpdateRecordGeocode = (
    recordId: string,
    geo: GeocodedLocationResult
  ) => {
    setRecords((prev) =>
      prev.map((rec) =>
        rec.id === recordId
          ? {
              ...rec,
              latitude: geo.latitude,
              longitude: geo.longitude,
              boundingBox: geo.boundingBox,
              placeType: geo.placeType,
              resolvedDisplayName: geo.displayName,
              boundaryGeoJson: geo.boundaryGeoJson,
              geocodingProvider: geo.provider,
            }
          : rec
      )
    );
    setLastGeocodeError(null);
  };

  const requestFloodAnalysis = async (input: {
    location: string;
    rainfall: number;
    waterLevel: number;
    weatherCondition: WeatherCondition;
    timestamp: string;
  }): Promise<
    | { ok: true; data: AnalyzeFloodApiResponse }
    | { ok: false; validationError: string }
  > => {
    const endpoints = ["/.netlify/functions/analyzeFlood", "/api/analyze-flood"];
    let lastConnectionIssue =
      "Could not reach the Gemini flood analysis function.";

    for (const endpoint of endpoints) {
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            location: input.location,
            rainfall: input.rainfall,
            waterLevel: input.waterLevel,
            weatherCondition: input.weatherCondition,
            timestamp: input.timestamp,
          }),
        });

        const contentType = (
          response.headers.get("content-type") ?? ""
        ).toLowerCase();
        const rawText = await response.text();
        const trimmed = rawText.trimStart();

        if (trimmed.startsWith("<") || contentType.includes("text/html")) {
          lastConnectionIssue = `Endpoint ${endpoint} returned HTML instead of JSON (HTTP ${response.status}).`;
          continue;
        }

        if (!rawText) {
          lastConnectionIssue = `Endpoint ${endpoint} returned an empty response (HTTP ${response.status}).`;
          continue;
        }

        let parsed: AnalyzeFloodApiResponse | { error?: string };
        try {
          parsed = JSON.parse(rawText) as
            | AnalyzeFloodApiResponse
            | { error?: string };
        } catch {
          lastConnectionIssue = `Endpoint ${endpoint} returned invalid JSON (HTTP ${response.status}).`;
          continue;
        }

        if (response.status === 400 && "error" in parsed && parsed.error) {
          return { ok: false, validationError: parsed.error };
        }

        if (!response.ok || ("error" in parsed && parsed.error)) {
          lastConnectionIssue =
            "error" in parsed && parsed.error
              ? parsed.error
              : `Analysis service returned HTTP ${response.status}.`;
          continue;
        }

        if (
          "riskLevel" in parsed &&
          "explanation" in parsed &&
          Array.isArray(parsed.recommendations)
        ) {
          return { ok: true, data: parsed };
        }

        lastConnectionIssue = `Endpoint ${endpoint} returned an incomplete analysis payload.`;
      } catch (err) {
        lastConnectionIssue =
          err instanceof Error && err.message
            ? `Network error reaching ${endpoint} (${err.message}).`
            : `Network error reaching ${endpoint}.`;
      }
    }

    return {
      ok: true,
      data: computePrototypeRuleEstimate(
        input,
        `Gemini AI analysis endpoint is currently unavailable (${lastConnectionIssue}). Showing a clearly labelled prototype rule-based fallback estimate — not a Gemini AI prediction.`
      ),
    };
  };

  const handleAnalyzeFlood = async (input: {
    location: string;
    rainfall: number;
    waterLevel: number;
    weatherCondition: WeatherCondition;
    timestamp: string;
  }) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    setLastGeocodeError(null);

    try {
      const [analysisSettled, geocodeSettled] = await Promise.allSettled([
        requestFloodAnalysis(input),
        geocodeLocationSafely(input.location),
      ]);

      const outcome =
        analysisSettled.status === "fulfilled"
          ? analysisSettled.value
          : {
              ok: true as const,
              data: computePrototypeRuleEstimate(
                input,
                "Gemini AI analysis service could not be reached. Showing a clearly labelled prototype rule-based fallback estimate — not a Gemini AI prediction."
              ),
            };

      if (!outcome.ok) {
        setAnalysisError(outcome.validationError);
        return;
      }

      let geoData: GeocodedLocationResult | null = null;
      if (geocodeSettled.status === "fulfilled") {
        geoData = geocodeSettled.value;
      } else {
        const reason = geocodeSettled.reason;
        setLastGeocodeError(
          reason instanceof Error
            ? reason.message
            : `Unable to resolve map coordinates for "${input.location}".`
        );
      }

      const analysisResult = outcome.data;

      const newRecord: FloodRecord = {
        id:
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `rec-${Date.now()}`,
        location: input.location,
        rainfall: input.rainfall,
        waterLevel: input.waterLevel,
        weatherCondition: input.weatherCondition,
        timestamp: input.timestamp,
        riskLevel: analysisResult.riskLevel,
        explanation: analysisResult.explanation,
        recommendations: analysisResult.recommendations,
        analysisSource: analysisResult.analysisSource,
        modelUsed: analysisResult.modelUsed,
        fallbackNotice: analysisResult.fallbackNotice,
        latitude: geoData?.latitude,
        longitude: geoData?.longitude,
        boundingBox: geoData?.boundingBox,
        placeType: geoData?.placeType,
        resolvedDisplayName: geoData?.displayName,
        boundaryGeoJson: geoData?.boundaryGeoJson,
        geocodingProvider: geoData?.provider,
      };

      setRecords((prev) => [newRecord, ...prev]);
      setSelectedRecordId(newRecord.id);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => {
      const updated = prev.filter((r) => r.id !== id);
      if (selectedRecordId === id) {
        setSelectedRecordId(updated[0]?.id ?? null);
      }
      return updated;
    });
  };

  const handleLoadSamples = () => {
    const samples = resetDemoSampleRecords();
    setRecords(samples);
    setSelectedRecordId(samples[0]?.id ?? null);
    setAnalysisError(null);
  };

  const handleClearAll = () => {
    setRecords([]);
    setSelectedRecordId(null);
  };

  const handleSelectAndInspect = (record: FloodRecord) => {
    setSelectedRecordId(record.id);
    if (activeSection !== "dashboard" && activeSection !== "risk-analysis") {
      setActiveSection("risk-analysis");
    }
  };

  return (
    <>
      <CustomCursor />

      {authChecking ? (
        <div className="relative min-h-screen flex items-center justify-center text-slate-200 px-4">
          <FloodBackdrop showWaves={false} showRain={false} />
          <div className="relative z-10 glass-panel rounded-2xl px-6 py-5 flex items-center gap-3 text-sm">
            <Loader2
              className="h-4 w-4 text-cyan-300 animate-spin"
              aria-hidden="true"
            />
            <span>Checking authentication session...</span>
          </div>
        </div>
      ) : !authUser ? (
        <AuthPage
          onLoginSuccess={handleLoginSuccess}
          storageAvailable={authStorageAvailable}
          initialNotice={authNotice}
        />
      ) : viewMode === "landing" ? (
        <LandingPage
          onOpenDashboard={handleOpenDashboard}
          recordCount={records.length}
        />
      ) : (
        <div className="relative min-h-screen flex text-slate-100 animate-fade-up">
          <FloodBackdrop showWaves={false} showRain={false} />

          <Sidebar
            activeSection={activeSection}
            onSelectSection={setActiveSection}
            onBackToLanding={handleBackToLanding}
            onLogout={() => {
              void handleLogout();
            }}
            currentUser={authUser}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
            alertCount={elevatedAlertCount}
          />

          <div className="relative z-10 flex-1 min-w-0 flex flex-col">
            <header className="sticky top-0 z-30 bg-[#040B1A]/80 backdrop-blur-md border-b border-cyan-400/15 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation menu"
                  className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-400/25 bg-slate-900/70 text-slate-200 hover:border-cyan-400/50 shrink-0"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                  <h1 className="text-base sm:text-lg font-bold text-white truncate font-display">
                    AI-Assisted Urban Flood Management &amp; Emergency Response
                    Platform
                  </h1>
                  <p className="text-xs text-slate-400 truncate">
                    {SECTION_TITLES[activeSection]} · Prototype Demo Storage
                    {health
                      ? health.geminiConfigured
                        ? " · Gemini AI Ready"
                        : " · Rule-Based Prototype Mode"
                      : ""}
                  </p>
                </div>
              </div>

              <div className="hidden md:flex items-center gap-4 shrink-0 text-xs text-slate-400">
                <span>Operator: {authUser.username}</span>
                <span>·</span>
                <span>Prototype Estimates Only</span>
              </div>
            </header>

            <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1200px] w-full mx-auto">
              {loginSuccessBanner && (
                <div
                  role="status"
                  className="mb-5 rounded-xl border border-emerald-400/35 bg-emerald-950/50 backdrop-blur-md px-4 py-3 text-sm text-emerald-100 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2
                      className="h-4 w-4 text-emerald-300 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{loginSuccessBanner}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLoginSuccessBanner(null)}
                    aria-label="Dismiss login message"
                    className="rounded-lg p-1 text-emerald-200 hover:bg-emerald-900/50"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              {activeSection === "dashboard" && (
                <div className="space-y-6 animate-fade-up">
                  <section
                    aria-label="Dashboard Summary Metrics"
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
                  >
                    <div
                      data-cursor-interactive="true"
                      className="glass-panel glass-panel-hover rounded-2xl p-5"
                    >
                      <p className="text-xs font-medium text-slate-400">
                        Total Flood Records
                      </p>
                      <p className="text-2xl font-bold font-mono tabular-nums text-white mt-1.5">
                        {records.length}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Stored in Local Demo Storage
                      </p>
                    </div>

                    <div
                      data-cursor-interactive="true"
                      className="glass-panel glass-panel-hover rounded-2xl p-5"
                    >
                      <p className="text-xs font-medium text-slate-400">
                        Latest Rainfall
                      </p>
                      <p className="text-2xl font-bold font-mono tabular-nums text-cyan-300 mt-1.5">
                        {latestRecord ? `${latestRecord.rainfall} mm` : "—"}
                      </p>
                      <p className="text-xs text-slate-400 mt-1 truncate">
                        {latestRecord
                          ? `${latestRecord.location} · ${latestRecord.weatherCondition}`
                          : "No submissions yet"}
                      </p>
                    </div>

                    <div
                      data-cursor-interactive="true"
                      className="glass-panel glass-panel-hover rounded-2xl p-5"
                    >
                      <p className="text-xs font-medium text-slate-400">
                        Latest Water Level
                      </p>
                      <p className="text-2xl font-bold font-mono tabular-nums text-teal-300 mt-1.5">
                        {latestRecord ? `${latestRecord.waterLevel} m` : "—"}
                      </p>
                      <p className="text-xs text-slate-400 mt-1 truncate">
                        {latestRecord
                          ? `Reported for ${latestRecord.location}`
                          : "No submissions yet"}
                      </p>
                    </div>

                    <div
                      data-cursor-interactive="true"
                      className="glass-panel glass-panel-hover rounded-2xl p-5"
                    >
                      <p className="text-xs font-medium text-slate-400">
                        Current Estimated Flood Risk
                      </p>
                      <div className="mt-2">
                        {latestRecord ? (
                          <RiskBadge level={latestRecord.riskLevel} size="md" />
                        ) : (
                          <span className="text-xl font-bold text-slate-500">
                            —
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-2">
                        Prototype estimate only
                      </p>
                    </div>
                  </section>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    <div className="lg:col-span-5">
                      <FloodInputCard
                        onAnalyze={handleAnalyzeFlood}
                        isAnalyzing={isAnalyzing}
                      />
                    </div>
                    <div className="lg:col-span-7 flex">
                      <div className="w-full flex flex-col [&>section]:flex-1">
                        <RiskAnalysisResultCard
                          record={selectedRecord}
                          isAnalyzing={isAnalyzing}
                          error={analysisError}
                        />
                      </div>
                    </div>
                  </div>

                  <RecordsTable
                    records={records}
                    selectedRecordId={selectedRecord?.id ?? null}
                    onSelectRecord={(rec) => setSelectedRecordId(rec.id)}
                    onDeleteRecord={handleDeleteRecord}
                    onLoadSamples={handleLoadSamples}
                  />
                </div>
              )}

              {activeSection === "monitoring" && (
                <FloodMonitoringView
                  records={records}
                  selectedRecordId={selectedRecord?.id ?? null}
                  onSelectRecord={handleSelectAndInspect}
                  onDeleteRecord={handleDeleteRecord}
                  onLoadSamples={handleLoadSamples}
                  onGoToInput={() => setActiveSection("dashboard")}
                />
              )}

              {activeSection === "risk-mapping" && (
                <FloodRiskMappingView
                  records={records}
                  selectedRecord={selectedRecord}
                  onSelectRecord={(rec) => setSelectedRecordId(rec.id)}
                  onUpdateRecordGeocode={handleUpdateRecordGeocode}
                  onGoToInput={() => setActiveSection("dashboard")}
                  health={health}
                  lastGeocodeError={lastGeocodeError}
                />
              )}

              {activeSection === "risk-analysis" && (
                <RiskAnalysisView
                  records={records}
                  selectedRecord={selectedRecord}
                  onSelectRecord={(rec) => setSelectedRecordId(rec.id)}
                  onGoToInput={() => setActiveSection("dashboard")}
                />
              )}

              {activeSection === "alerts" && (
                <AlertsView
                  records={records}
                  onInspectRecord={(rec) => {
                    setSelectedRecordId(rec.id);
                    setActiveSection("risk-analysis");
                  }}
                />
              )}

              {activeSection === "reports" && (
                <ReportsView
                  records={records}
                  onResetSamples={handleLoadSamples}
                  onClearAll={handleClearAll}
                />
              )}
            </main>
          </div>
        </div>
      )}
    </>
  );
}
