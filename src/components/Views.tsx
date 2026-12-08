import { useState } from "react";
import {
  AlertTriangle,
  Download,
  FileJson,
  Info,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { FloodRecord, RiskLevel } from "../types/flood";
import {
  exportRecordsAsCsv,
  exportRecordsAsJson,
  formatRecordDateTime,
} from "../services/floodStorage";
import { RiskBadge } from "./RiskBadge";
import { RiskAnalysisResultCard } from "./RiskAnalysisResultCard";
import { RecordsTable } from "./RecordsTable";

interface MonitoringViewProps {
  records: FloodRecord[];
  selectedRecordId: string | null;
  onSelectRecord: (record: FloodRecord) => void;
  onDeleteRecord: (id: string) => void;
  onLoadSamples: () => void;
  onGoToInput: () => void;
}

export function FloodMonitoringView({
  records,
  selectedRecordId,
  onSelectRecord,
  onDeleteRecord,
  onLoadSamples,
  onGoToInput,
}: MonitoringViewProps) {
  const chartRecords = records.slice(0, 6).reverse();
  const maxRainfall = Math.max(150, ...records.map((r) => r.rainfall));
  const maxWater = Math.max(4, ...records.map((r) => r.waterLevel));

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="glass-panel rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-white">
              Submitted Observations &amp; Hydrological Comparison
            </h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Visualizing rainfall and water levels across records saved in
              Local Demo Storage (no live external sensor feeds connected).
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToInput}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.25)] hover:brightness-105 transition-all whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Flood Entry</span>
          </button>
        </div>

        {records.length === 0 ? (
          <div className="rounded-xl border border-dashed border-cyan-400/25 bg-slate-950/40 p-8 text-center">
            <p className="text-sm text-slate-300">
              No monitoring entries available yet. Add a flood observation from
              the Dashboard or load sample demo records.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Clean Dual-Bar SVG Comparison Graph */}
            <div className="rounded-xl border border-cyan-400/15 bg-slate-950/60 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <p className="text-xs font-semibold text-slate-200">
                  Recent Submissions: Rainfall (mm) vs. Water Level (m)
                </p>
                <div className="flex items-center gap-4 text-xs text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-sky-400" />
                    Rainfall (mm)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-teal-400" />
                    Water Level (m)
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 items-end pt-3">
                {chartRecords.map((rec) => {
                  const rainH = Math.max(
                    10,
                    Math.round((rec.rainfall / maxRainfall) * 128)
                  );
                  const waterH = Math.max(
                    10,
                    Math.round((rec.waterLevel / maxWater) * 128)
                  );
                  return (
                    <div
                      key={rec.id}
                      className="flex flex-col items-center gap-2"
                    >
                      <div className="h-36 w-full flex items-end justify-center gap-2 border-b border-cyan-400/15 pb-1">
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-[11px] font-mono tabular-nums text-sky-300">
                            {rec.rainfall}
                          </span>
                          <div
                            style={{ height: `${rainH}px` }}
                            className="w-5 rounded-t-md bg-gradient-to-t from-sky-600 to-cyan-400 shadow-[0_0_12px_rgba(56,189,248,0.28)]"
                          />
                        </div>
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-[11px] font-mono tabular-nums text-teal-300">
                            {rec.waterLevel}
                          </span>
                          <div
                            style={{ height: `${waterH}px` }}
                            className="w-5 rounded-t-md bg-gradient-to-t from-teal-600 to-emerald-300 shadow-[0_0_12px_rgba(45,212,191,0.24)]"
                          />
                        </div>
                      </div>
                      <p className="text-xs font-medium text-slate-200 truncate max-w-full text-center">
                        {rec.location}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              {records.slice(0, 8).map((rec) => {
                const rainPct = Math.min(100, (rec.rainfall / maxRainfall) * 100);
                const waterPct = Math.min(100, (rec.waterLevel / maxWater) * 100);
                return (
                  <div
                    key={rec.id}
                    data-cursor-interactive="true"
                    className="rounded-xl border border-cyan-400/15 bg-slate-950/45 p-4 hover:border-cyan-400/35 transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="text-sm font-bold text-white">
                          {rec.location}
                        </span>
                        <span className="text-slate-500" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs text-slate-300">
                          {rec.weatherCondition}
                        </span>
                        <span className="text-slate-500" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs font-mono tabular-nums text-slate-400">
                          {formatRecordDateTime(rec.timestamp)}
                        </span>
                      </div>
                      <RiskBadge level={rec.riskLevel} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-slate-400 font-medium">
                            Rainfall
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-cyan-300">
                            {rec.rainfall} mm
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded bg-slate-800/90 overflow-hidden">
                          <div
                            className="h-full rounded bg-gradient-to-r from-sky-500 to-cyan-300"
                            style={{ width: `${Math.max(rainPct, 3)}%` }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-slate-400 font-medium">
                            Water Level
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-teal-300">
                            {rec.waterLevel} m
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded bg-slate-800/90 overflow-hidden">
                          <div
                            className="h-full rounded bg-gradient-to-r from-teal-500 to-emerald-300"
                            style={{ width: `${Math.max(waterPct, 3)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <RecordsTable
        records={records}
        selectedRecordId={selectedRecordId}
        onSelectRecord={onSelectRecord}
        onDeleteRecord={onDeleteRecord}
        onLoadSamples={onLoadSamples}
        title="All Monitoring Records"
      />
    </div>
  );
}

interface RiskAnalysisViewProps {
  records: FloodRecord[];
  selectedRecord: FloodRecord | null;
  onSelectRecord: (record: FloodRecord) => void;
  onGoToInput: () => void;
}

export function RiskAnalysisView({
  records,
  selectedRecord,
  onSelectRecord,
  onGoToInput,
}: RiskAnalysisViewProps) {
  const activeRecord = selectedRecord ?? records[0] ?? null;

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex-1 min-w-0">
          <label
            htmlFor="select-analysis-record"
            className="block text-xs font-semibold text-slate-300 mb-1.5"
          >
            Select Submitted Record to Inspect
          </label>
          <select
            id="select-analysis-record"
            value={activeRecord?.id ?? ""}
            onChange={(e) => {
              const found = records.find((r) => r.id === e.target.value);
              if (found) onSelectRecord(found);
            }}
            disabled={records.length === 0}
            className="w-full sm:max-w-md min-h-[42px] rounded-xl border border-cyan-400/25 bg-slate-950/75 px-3 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20 disabled:opacity-50"
          >
            {records.length === 0 ? (
              <option value="" className="bg-slate-950">
                No records available
              </option>
            ) : (
              records.map((r) => (
                <option key={r.id} value={r.id} className="bg-slate-950">
                  {r.location} — {r.rainfall} mm / {r.waterLevel} m (
                  {r.riskLevel} Risk)
                </option>
              ))
            )}
          </select>
        </div>

        <button
          type="button"
          onClick={onGoToInput}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.25)] hover:brightness-105 transition-all whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Analyze New Input</span>
        </button>
      </div>

      <RiskAnalysisResultCard
        record={activeRecord}
        isAnalyzing={false}
        error={null}
      />
    </div>
  );
}

interface AlertsViewProps {
  records: FloodRecord[];
  onInspectRecord: (record: FloodRecord) => void;
}

export function AlertsView({ records, onInspectRecord }: AlertsViewProps) {
  const [severityFilter, setSeverityFilter] = useState<
    "All" | "High" | "Medium"
  >("All");

  const alertRecords = records.filter((r) => {
    if (severityFilter === "High") return r.riskLevel === "High";
    if (severityFilter === "Medium") return r.riskLevel === "Medium";
    return r.riskLevel === "High" || r.riskLevel === "Medium";
  });

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="rounded-2xl border border-amber-400/35 bg-amber-950/45 backdrop-blur-md p-4 flex items-start gap-3">
        <Info
          className="h-5 w-5 text-amber-300 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="text-sm text-amber-100">
          <p className="font-semibold">
            Prototype Advisories — Not Official Flood Warnings
          </p>
          <p className="mt-0.5 text-amber-200/85">
            These advisories are generated strictly from High and Medium risk
            entries saved in Local Demo Storage. Always verify emergencies with
            local authorities.
          </p>
        </div>
      </div>

      <div className="glass-panel rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-bold text-white">
              Active Risk Advisories
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Showing{" "}
              <span className="font-mono tabular-nums text-cyan-300">
                {alertRecords.length}
              </span>{" "}
              elevated risk records
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter advisories by severity"
            className="inline-flex items-center gap-1 p-1 bg-slate-950/75 border border-cyan-400/15 rounded-xl self-start"
          >
            {(["All", "High", "Medium"] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  severityFilter === sev
                    ? "bg-cyan-400/20 text-cyan-200 border border-cyan-400/35"
                    : "text-slate-400 hover:text-white border border-transparent"
                }`}
              >
                {sev === "All" ? "All Advisories" : `${sev} Risk`}
              </button>
            ))}
          </div>
        </div>

        {alertRecords.length === 0 ? (
          <div className="rounded-xl border border-dashed border-cyan-400/25 bg-slate-950/40 p-8 text-center">
            <AlertTriangle
              className="h-6 w-6 text-slate-400 mx-auto mb-2"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-white">
              No elevated risk advisories found
            </p>
            <p className="text-sm text-slate-400 mt-1">
              High or Medium risk submissions will appear here for quick
              emergency review.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {alertRecords.map((rec) => (
              <div
                key={rec.id}
                data-cursor-interactive="true"
                className="rounded-xl border border-cyan-400/15 bg-slate-950/50 p-5 flex flex-col gap-3 hover:border-cyan-400/35 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-white">
                      {rec.location}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      <span className="font-mono tabular-nums text-cyan-300">
                        {rec.rainfall} mm
                      </span>{" "}
                      rainfall ·{" "}
                      <span className="font-mono tabular-nums text-teal-300">
                        {rec.waterLevel} m
                      </span>{" "}
                      water level · {rec.weatherCondition} ·{" "}
                      <span className="font-mono tabular-nums">
                        {formatRecordDateTime(rec.timestamp)}
                      </span>
                    </p>
                  </div>
                  <RiskBadge level={rec.riskLevel} />
                </div>

                <p className="text-sm text-slate-300 leading-relaxed">
                  {rec.explanation}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-cyan-400/10">
                  <p className="text-xs text-slate-300">
                    Recommended action: {rec.recommendations[0]}
                  </p>
                  <button
                    type="button"
                    onClick={() => onInspectRecord(rec)}
                    className="text-xs font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
                  >
                    View Full Guidance
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface ReportsViewProps {
  records: FloodRecord[];
  onResetSamples: () => void;
  onClearAll: () => void;
}

export function ReportsView({
  records,
  onResetSamples,
  onClearAll,
}: ReportsViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  const countByRisk = (level: RiskLevel) =>
    records.filter((r) => r.riskLevel === level).length;

  const highCount = countByRisk("High");
  const medCount = countByRisk("Medium");
  const lowCount = countByRisk("Low");
  const total = records.length;

  const avgRainfall =
    total > 0
      ? (records.reduce((sum, r) => sum + r.rainfall, 0) / total).toFixed(1)
      : "0.0";

  const peakWaterLevel =
    total > 0
      ? Math.max(...records.map((r) => r.waterLevel)).toFixed(1)
      : "0.0";

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="glass-panel rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-lg font-bold text-white">
              Flood Records &amp; Summary Report
            </h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Export or print records stored in Local Demo Storage. All risk
              estimates are prototype outputs only.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 no-print">
            <button
              type="button"
              disabled={total === 0}
              onClick={() => exportRecordsAsCsv(records)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:brightness-105 disabled:opacity-50 transition-all whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download CSV</span>
            </button>

            <button
              type="button"
              disabled={total === 0}
              onClick={() => exportRecordsAsJson(records)}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/25 bg-slate-900/80 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download JSON</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/25 bg-slate-900/80 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 transition-colors whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Print Summary</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <div className="rounded-xl border border-cyan-400/15 bg-slate-950/55 p-4">
            <p className="text-xs font-medium text-slate-400">Total Records</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-white mt-1">
              {total}
            </p>
          </div>
          <div className="rounded-xl border border-cyan-400/15 bg-slate-950/55 p-4">
            <p className="text-xs font-medium text-slate-400">High Risk</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-red-300 mt-1">
              {highCount}
            </p>
          </div>
          <div className="rounded-xl border border-cyan-400/15 bg-slate-950/55 p-4">
            <p className="text-xs font-medium text-slate-400">Medium Risk</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-amber-300 mt-1">
              {medCount}
            </p>
          </div>
          <div className="rounded-xl border border-cyan-400/15 bg-slate-950/55 p-4">
            <p className="text-xs font-medium text-slate-400">Avg. Rainfall</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-cyan-300 mt-1">
              {avgRainfall} mm
            </p>
          </div>
          <div className="rounded-xl border border-cyan-400/15 bg-slate-950/55 p-4">
            <p className="text-xs font-medium text-slate-400">
              Peak Water Level
            </p>
            <p className="text-2xl font-bold font-mono tabular-nums text-teal-300 mt-1">
              {peakWaterLevel} m
            </p>
          </div>
        </div>

        {total > 0 && (
          <div className="rounded-xl border border-cyan-400/15 bg-slate-950/50 p-4 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 mb-2.5">
              <span className="font-semibold">Risk Distribution</span>
              <span className="font-mono tabular-nums text-slate-400">
                High: {highCount} · Medium: {medCount} · Low: {lowCount}
              </span>
            </div>
            <div className="h-3 w-full rounded-md bg-slate-900 overflow-hidden flex">
              {highCount > 0 && (
                <div
                  style={{ width: `${(highCount / total) * 100}%` }}
                  className="bg-red-500/85 h-full"
                />
              )}
              {medCount > 0 && (
                <div
                  style={{ width: `${(medCount / total) * 100}%` }}
                  className="bg-amber-400/85 h-full"
                />
              )}
              {lowCount > 0 && (
                <div
                  style={{ width: `${(lowCount / total) * 100}%` }}
                  className="bg-teal-400/85 h-full"
                />
              )}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-cyan-400/15 no-print">
          <p className="text-xs text-slate-400">
            Local Demo Storage management (browser only):
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setConfirmClear(false);
                onResetSamples();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/25 bg-slate-900/80 px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-400/50 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Restore Sample Records</span>
            </button>

            {!confirmClear ? (
              <button
                type="button"
                disabled={total === 0}
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-400/30 bg-slate-900/80 px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-red-950/60 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Demo Storage</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="rounded-xl bg-red-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-500 whitespace-nowrap"
                >
                  Confirm Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-xl border border-cyan-400/20 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {records.length > 0 && (
        <div className="glass-panel rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-cyan-400/15">
            <h3 className="text-sm font-bold text-white">Complete Record Log</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-cyan-400/15 bg-slate-950/60 text-xs font-semibold text-slate-300">
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4 text-right">Rainfall</th>
                  <th className="py-3 px-4 text-right">Water Level</th>
                  <th className="py-3 px-4">Weather</th>
                  <th className="py-3 px-4">Date and Time</th>
                  <th className="py-3 px-4">Risk Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyan-400/10 text-sm">
                {records.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-semibold text-white">
                      {rec.location}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-cyan-200">
                      {rec.rainfall} mm
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-teal-200">
                      {rec.waterLevel} m
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      {rec.weatherCondition}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-400">
                      {formatRecordDateTime(rec.timestamp)}
                    </td>
                    <td className="py-3 px-4">
                      <RiskBadge level={rec.riskLevel} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
