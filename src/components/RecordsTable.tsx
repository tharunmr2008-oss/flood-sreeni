import { useMemo, useState } from "react";
import { Eye, Search, Trash2 } from "lucide-react";
import { FloodRecord, RiskLevel } from "../types/flood";
import { formatRecordDateTime } from "../services/floodStorage";
import { RiskBadge } from "./RiskBadge";

interface RecordsTableProps {
  records: FloodRecord[];
  selectedRecordId: string | null;
  onSelectRecord: (record: FloodRecord) => void;
  onDeleteRecord: (id: string) => void;
  onLoadSamples: () => void;
  title?: string;
}

type RiskFilter = "All" | RiskLevel;

export function RecordsTable({
  records,
  selectedRecordId,
  onSelectRecord,
  onDeleteRecord,
  onLoadSamples,
  title = "Submitted Flood Records",
}: RecordsTableProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [riskFilter, setRiskFilter] = useState<RiskFilter>("All");

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      const matchesRisk = riskFilter === "All" || rec.riskLevel === riskFilter;
      const matchesQuery =
        !q ||
        rec.location.toLowerCase().includes(q) ||
        rec.weatherCondition.toLowerCase().includes(q);
      return matchesRisk && matchesQuery;
    });
  }, [records, searchQuery, riskFilter]);

  return (
    <section
      aria-labelledby="records-table-heading"
      className="glass-panel rounded-2xl overflow-hidden"
    >
      <div className="p-5 border-b border-cyan-400/15 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2
            id="records-table-heading"
            className="text-lg font-bold text-white"
          >
            {title}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Local Demo Storage ·{" "}
            <span className="font-mono tabular-nums text-cyan-300">
              {records.length}
            </span>{" "}
            {records.length === 1 ? "record" : "records"} saved in this browser
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search location..."
              aria-label="Search flood records by location"
              className="w-full sm:w-52 min-h-[40px] rounded-xl border border-cyan-400/20 bg-slate-950/70 pl-9 pr-3 py-1.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
            />
          </div>

          <div
            role="group"
            aria-label="Filter records by risk level"
            className="inline-flex items-center gap-1 p-1 bg-slate-950/75 border border-cyan-400/15 rounded-xl"
          >
            {(["All", "High", "Medium", "Low"] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setRiskFilter(level)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  riskFilter === level
                    ? "bg-cyan-400/20 text-cyan-200 border border-cyan-400/35"
                    : "text-slate-400 hover:text-white border border-transparent"
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-semibold text-white">
            No flood records stored yet
          </p>
          <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
            Submit flood details in the form above to generate an estimate and
            store a record in Local Demo Storage, or load sample demo records.
          </p>
          <button
            type="button"
            onClick={onLoadSamples}
            className="mt-4 inline-flex items-center justify-center rounded-xl border border-cyan-400/30 bg-slate-900/80 px-4 py-2 text-sm font-medium text-cyan-200 hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Load Sample Demo Records
          </button>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="p-8 text-center">
          <p className="text-sm font-medium text-slate-200">
            No records match your current filter
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery("");
              setRiskFilter("All");
            }}
            className="mt-3 text-sm font-medium text-cyan-300 hover:text-cyan-200 underline"
          >
            Clear search and filter
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-cyan-400/15 bg-slate-950/60 text-xs font-semibold text-slate-300">
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4 text-right">Rainfall</th>
                <th className="py-3 px-4 text-right">Water Level</th>
                <th className="py-3 px-4">Weather Condition</th>
                <th className="py-3 px-4">Date and Time</th>
                <th className="py-3 px-4">Estimated Risk</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-400/10 text-sm">
              {filteredRecords.map((rec) => {
                const isSelected = rec.id === selectedRecordId;
                return (
                  <tr
                    key={rec.id}
                    className={`transition-colors ${
                      isSelected
                        ? "bg-cyan-400/10"
                        : "hover:bg-slate-800/45"
                    }`}
                  >
                    <td className="py-3 px-4 font-semibold text-white">
                      {rec.location}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-cyan-200 whitespace-nowrap">
                      {rec.rainfall} mm
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-teal-200 whitespace-nowrap">
                      {rec.waterLevel} m
                    </td>
                    <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                      {rec.weatherCondition}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-400 whitespace-nowrap">
                      {formatRecordDateTime(rec.timestamp)}
                    </td>
                    <td className="py-3 px-4">
                      <RiskBadge level={rec.riskLevel} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectRecord(rec)}
                          aria-label={`View analysis for ${rec.location}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/20 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200 transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteRecord(rec.id)}
                          aria-label={`Delete record for ${rec.location}`}
                          className="inline-flex items-center justify-center rounded-lg border border-cyan-400/20 bg-slate-900/80 p-1.5 text-slate-400 hover:bg-red-950/70 hover:text-red-300 hover:border-red-400/40 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
