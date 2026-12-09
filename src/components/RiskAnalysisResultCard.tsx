import { AlertCircle, Check, Info } from "lucide-react";
import { FloodRecord } from "../types/flood";
import { formatRecordDateTime } from "../services/floodStorage";
import { RiskBadge } from "./RiskBadge";

interface RiskAnalysisResultCardProps {
  record: FloodRecord | null;
  isAnalyzing: boolean;
  error: string | null;
}

export function RiskAnalysisResultCard({
  record,
  isAnalyzing,
  error,
}: RiskAnalysisResultCardProps) {
  return (
    <section
      aria-labelledby="risk-result-heading"
      data-cursor-interactive="true"
      className="glass-panel rounded-2xl p-6 flex flex-col justify-between"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2
              id="risk-result-heading"
              className="text-lg font-bold text-white"
            >
              Flood Risk Analysis
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Prototype estimate — not an official flood warning
            </p>
          </div>
          {record && !isAnalyzing && !error && (
            <RiskBadge level={record.riskLevel} size="md" />
          )}
        </div>

        {isAnalyzing && (
          <div className="space-y-4 py-2" aria-busy="true">
            <div className="h-14 w-full rounded-xl bg-slate-800/60 animate-pulse" />
            <div className="space-y-2">
              <div className="h-4 w-full rounded bg-slate-800/60 animate-pulse" />
              <div className="h-4 w-5/6 rounded bg-slate-800/60 animate-pulse" />
            </div>
            <div className="space-y-2 pt-2">
              <div className="h-4 w-3/4 rounded bg-slate-800/60 animate-pulse" />
              <div className="h-4 w-2/3 rounded bg-slate-800/60 animate-pulse" />
            </div>
          </div>
        )}

        {error && !isAnalyzing && (
          <div
            role="alert"
            className="rounded-xl border border-red-400/40 bg-red-950/60 p-4 text-sm text-red-100 flex items-start gap-3 mb-4"
          >
            <AlertCircle
              className="h-5 w-5 text-red-300 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">Unable to complete analysis</p>
              <p className="mt-1 text-red-200">{error}</p>
            </div>
          </div>
        )}

        {!isAnalyzing && !record && !error && (
          <div className="rounded-xl border border-dashed border-cyan-400/25 bg-slate-950/40 p-6 text-center">
            <p className="text-sm font-medium text-slate-200">
              No observation selected yet
            </p>
            <p className="text-sm text-slate-400 mt-1">
              Enter Location, Rainfall, Water Level, and Weather Condition on
              the left, then click Analyze Flood Risk.
            </p>
          </div>
        )}

        {!isAnalyzing && !error && record && (
          <div className="space-y-5">
            {record.analysisSource === "prototype-rules" ? (
              <div
                role="status"
                className="rounded-xl border border-amber-400/35 bg-amber-950/45 p-3.5 text-xs text-amber-100 flex items-start gap-2.5"
              >
                <AlertCircle
                  className="h-4 w-4 text-amber-300 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-semibold text-amber-200">
                    Prototype Rule-Based Fallback (Not a Gemini AI Prediction)
                  </p>
                  <p className="mt-0.5 text-amber-100/85 leading-relaxed">
                    {record.fallbackNotice ??
                      "Gemini AI is currently unavailable. Showing a prototype rule-based estimate for your submitted values."}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-cyan-400/25 bg-cyan-950/30 px-3.5 py-2 text-xs text-cyan-200 flex items-center justify-between gap-2">
                <span className="font-medium">
                  Analyzed with Gemini AI
                  {record.modelUsed ? ` (${record.modelUsed})` : ""}
                </span>
                <span className="text-cyan-300/80">Prototype Output</span>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-cyan-400/15 bg-slate-950/55 p-3.5">
              <div>
                <p className="text-xs text-slate-400">Location</p>
                <p className="text-sm font-semibold text-white truncate mt-0.5">
                  {record.location}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Rainfall</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-cyan-300 mt-0.5">
                  {record.rainfall} mm
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Water Level</p>
                <p className="text-sm font-semibold font-mono tabular-nums text-teal-300 mt-0.5">
                  {record.waterLevel} m
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Weather</p>
                <p className="text-sm font-semibold text-white truncate mt-0.5">
                  {record.weatherCondition}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-400 font-mono tabular-nums">
              Recorded: {formatRecordDateTime(record.timestamp)}
            </p>

            <div>
              <h3 className="text-sm font-semibold text-white mb-1.5">
                Assessment Summary
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {record.explanation}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white mb-2">
                Basic Safety Recommendations
              </h3>
              <ul className="space-y-2">
                {record.recommendations.map((rec, index) => (
                  <li
                    key={index}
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
          </div>
        )}
      </div>

      <div className="mt-5 pt-3 border-t border-cyan-400/15 flex items-start gap-2 text-xs text-slate-400">
        <Info
          className="h-4 w-4 text-cyan-300 shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <p>
          Prototype estimate only — not an official flood warning.
          {!error && record
            ? record.analysisSource === "gemini-ai"
              ? ` Analyzed using Gemini AI${record.modelUsed ? ` (${record.modelUsed})` : ""}.`
              : " Estimated via prototype rule-based fallback (not Gemini AI)."
            : ""}
        </p>
      </div>
    </section>
  );
}
