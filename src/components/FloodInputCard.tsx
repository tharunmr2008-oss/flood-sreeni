import { FormEvent, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { WEATHER_CONDITIONS, WeatherCondition } from "../types/flood";
import { formatRecordDateTime } from "../services/floodStorage";

interface FloodInputCardProps {
  onAnalyze: (input: {
    location: string;
    rainfall: number;
    waterLevel: number;
    weatherCondition: WeatherCondition;
    timestamp: string;
  }) => Promise<void>;
  isAnalyzing: boolean;
}

export function FloodInputCard({ onAnalyze, isAnalyzing }: FloodInputCardProps) {
  const [location, setLocation] = useState("");
  const [rainfall, setRainfall] = useState("");
  const [waterLevel, setWaterLevel] = useState("");
  const [weatherCondition, setWeatherCondition] =
    useState<WeatherCondition>("Heavy Rain");
  const [currentTime, setCurrentTime] = useState(() => new Date().toISOString());
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(new Date().toISOString());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const trimmedLocation = location.trim();
    if (!trimmedLocation) {
      setValidationError("Please enter a location name (for example, Chennai).");
      return;
    }

    const parsedRainfall = Number(rainfall);
    if (
      rainfall.trim() === "" ||
      !Number.isFinite(parsedRainfall) ||
      parsedRainfall < 0
    ) {
      setValidationError("Please enter a valid rainfall amount of 0 mm or higher.");
      return;
    }

    const parsedWaterLevel = Number(waterLevel);
    if (
      waterLevel.trim() === "" ||
      !Number.isFinite(parsedWaterLevel) ||
      parsedWaterLevel < 0
    ) {
      setValidationError("Please enter a valid water level of 0 m or higher.");
      return;
    }

    const submissionTime = new Date().toISOString();
    setCurrentTime(submissionTime);

    await onAnalyze({
      location: trimmedLocation,
      rainfall: parsedRainfall,
      waterLevel: parsedWaterLevel,
      weatherCondition,
      timestamp: submissionTime,
    });
  };

  return (
    <section
      aria-labelledby="enter-flood-details-heading"
      data-cursor-interactive="true"
      className="glass-panel rounded-2xl p-6"
    >
      <div className="mb-5">
        <h2
          id="enter-flood-details-heading"
          className="text-lg font-bold text-white"
        >
          Enter Flood Details
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Date and time recorded automatically:{" "}
          <span className="font-mono tabular-nums text-cyan-300">
            {formatRecordDateTime(currentTime)}
          </span>
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="flood-location"
            className="block text-sm font-medium text-slate-200 mb-1.5"
          >
            Location
          </label>
          <input
            id="flood-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Chennai"
            maxLength={120}
            className="w-full min-h-[44px] rounded-xl border border-cyan-400/20 bg-slate-950/70 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="flood-rainfall"
              className="block text-sm font-medium text-slate-200 mb-1.5"
            >
              Rainfall (mm)
            </label>
            <input
              id="flood-rainfall"
              type="number"
              min="0"
              max="5000"
              step="any"
              value={rainfall}
              onChange={(e) => setRainfall(e.target.value)}
              placeholder="120"
              className="w-full min-h-[44px] rounded-xl border border-cyan-400/20 bg-slate-950/70 px-3.5 py-2 text-sm font-mono tabular-nums text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
              required
            />
          </div>

          <div>
            <label
              htmlFor="flood-water-level"
              className="block text-sm font-medium text-slate-200 mb-1.5"
            >
              Water Level (metres)
            </label>
            <input
              id="flood-water-level"
              type="number"
              min="0"
              max="100"
              step="any"
              value={waterLevel}
              onChange={(e) => setWaterLevel(e.target.value)}
              placeholder="3"
              className="w-full min-h-[44px] rounded-xl border border-cyan-400/20 bg-slate-950/70 px-3.5 py-2 text-sm font-mono tabular-nums text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
              required
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="flood-weather"
            className="block text-sm font-medium text-slate-200 mb-1.5"
          >
            Weather Condition
          </label>
          <select
            id="flood-weather"
            value={weatherCondition}
            onChange={(e) =>
              setWeatherCondition(e.target.value as WeatherCondition)
            }
            className="w-full min-h-[44px] rounded-xl border border-cyan-400/20 bg-slate-950/70 px-3.5 py-2 text-sm text-white focus:border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-400/20"
          >
            {WEATHER_CONDITIONS.map((condition) => (
              <option key={condition} value={condition} className="bg-slate-950 text-white">
                {condition}
              </option>
            ))}
          </select>
        </div>

        {validationError && (
          <div
            role="alert"
            className="rounded-xl border border-red-400/40 bg-red-950/60 px-3.5 py-2.5 text-sm text-red-200"
          >
            {validationError}
          </div>
        )}

        <div className="pt-1">
          <button
            type="submit"
            disabled={isAnalyzing}
            className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.28)] hover:shadow-[0_0_32px_rgba(34,211,238,0.48)] hover:brightness-105 disabled:opacity-60 disabled:cursor-not-allowed transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Analyzing Flood Risk...</span>
              </>
            ) : (
              <span>Analyze Flood Risk</span>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
