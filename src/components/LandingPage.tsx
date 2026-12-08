import {
  Activity,
  ArrowRight,
  BellRing,
  Cpu,
  LayoutDashboard,
  MapPinned,
  ShieldAlert,
  Waves,
} from "lucide-react";
import { NavSection } from "../types/flood";
import { FloodBackdrop } from "./FloodBackdrop";
import { GlowingCityMap } from "./GlowingCityMap";

interface LandingPageProps {
  onOpenDashboard: (section?: NavSection) => void;
  recordCount: number;
}

const FEATURES: {
  num: string;
  title: string;
  description: string;
  section: NavSection;
  span: string;
  icon: typeof Activity;
}[] = [
  {
    num: "01.",
    title: "Real-Time Flood Monitoring",
    description:
      "Log rainfall (mm), water level (m), and weather conditions in seconds to compare changing urban drainage load across submitted locations.",
    section: "monitoring",
    span: "md:col-span-3",
    icon: Activity,
  },
  {
    num: "02.",
    title: "Flood Risk Mapping",
    description:
      "Group and inspect location records by risk severity so emergency planners can spot high-runoff neighborhoods at a glance.",
    section: "risk-mapping",
    span: "md:col-span-3",
    icon: MapPinned,
  },
  {
    num: "03.",
    title: "AI-Based Flood Prediction",
    description:
      "Analyzes your latest observation with Gemini AI (and clearly labelled rule-based fallback) to output Low, Medium, or High risk with clear reasoning.",
    section: "risk-analysis",
    span: "md:col-span-2",
    icon: Cpu,
  },
  {
    num: "04.",
    title: "Early Warning Alerts",
    description:
      "Automatically highlights Medium and High risk entries in an advisory queue paired with immediate, practical safety steps.",
    section: "alerts",
    span: "md:col-span-2",
    icon: BellRing,
  },
  {
    num: "05.",
    title: "Emergency Response Dashboard",
    description:
      "Track total observations, peak water levels, and searchable history tables with one-click CSV, JSON, and print-ready summaries.",
    section: "dashboard",
    span: "md:col-span-2",
    icon: LayoutDashboard,
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Collect Data",
    detail:
      "Enter Location, Rainfall (mm), Water Level (m), and Weather Condition with automatic time capture.",
  },
  {
    step: "02",
    title: "Monitor Conditions",
    detail:
      "Track rainfall accumulation and water-level rises side by side across recorded locations.",
  },
  {
    step: "03",
    title: "Predict Flood Risk",
    detail:
      "Gemini AI evaluates the latest inputs to estimate Low, Medium, or High flood risk.",
  },
  {
    step: "04",
    title: "Send Alerts",
    detail:
      "Surface elevated-risk advisories and practical safety guidance for fast response.",
  },
];

export function LandingPage({ onOpenDashboard, recordCount }: LandingPageProps) {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="relative min-h-screen text-slate-100 overflow-x-hidden">
      <FloodBackdrop showWaves showRain />

      {/* Top Navigation Bar — strict 3-zone contract */}
      <header className="sticky top-0 z-40 border-b border-cyan-400/15 bg-[#040B1A]/80 backdrop-blur-md">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#hero"
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 font-display"
          >
            UrbanFlood AI
          </a>

          <nav
            aria-label="Landing Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
          >
            <button
              type="button"
              onClick={() => scrollToSection("about")}
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 py-1"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("features")}
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 py-1"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("workflow")}
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 py-1"
            >
              How It Works
            </button>
            <button
              type="button"
              onClick={() => onOpenDashboard("reports")}
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 py-1"
            >
              Reports
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onOpenDashboard("dashboard")}
              className="min-h-[40px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.28)] hover:shadow-[0_0_32px_rgba(34,211,238,0.48)] hover:brightness-105 transition-all whitespace-nowrap shrink-0"
            >
              <span>Explore Platform</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero Section */}
        <section
          id="hero"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20 lg:pt-20 lg:pb-24"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 animate-fade-up">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-cyan-300 mb-4">
                <Waves className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                <span>Smart Flood Monitoring Platform</span>
              </div>

              <h1
                className="font-display font-bold tracking-tight text-white leading-[1.08] text-balance"
                style={{ fontSize: "clamp(2.25rem, 4.4vw, 3.75rem)" }}
              >
                AI-Powered Urban Flood Intelligence
              </h1>

              <p className="mt-4 text-lg sm:text-xl font-medium text-cyan-200">
                Monitor floods. Predict risks. Protect lives.
              </p>

              <p className="mt-4 text-base text-slate-300 leading-relaxed max-w-xl">
                An interactive disaster-response prototype built to evaluate
                urban rainfall, rising water levels, and weather conditions
                using Gemini AI—turning field observations into clear Low,
                Medium, or High risk guidance in seconds.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenDashboard("dashboard")}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-6 py-3 text-sm font-semibold text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.32)] hover:shadow-[0_0_38px_rgba(34,211,238,0.5)] hover:brightness-105 transition-all whitespace-nowrap"
                >
                  <span>Explore Platform</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection("features")}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/35 bg-slate-900/60 backdrop-blur-md px-6 py-3 text-sm font-semibold text-cyan-100 hover:border-cyan-300/70 hover:bg-slate-800/70 transition-all whitespace-nowrap"
                >
                  <span>Learn More</span>
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-cyan-400/15 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
                <span>
                  <strong className="font-mono tabular-nums text-slate-200">
                    {recordCount}
                  </strong>{" "}
                  saved prototype observations
                </span>
                <span aria-hidden="true">·</span>
                <span>4-input rapid risk assessment</span>
                <span aria-hidden="true">·</span>
                <span>Prototype estimates only</span>
              </div>
            </div>

            <div className="lg:col-span-6 animate-fade-up">
              <GlowingCityMap />
            </div>
          </div>
        </section>

        {/* About the Platform */}
        <section
          id="about"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14"
        >
          <div className="glass-panel rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-cyan-300 tracking-wide">
                About the Platform
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
                Structured flood intelligence from observation to response
              </h2>
            </div>
            <div className="lg:col-span-7 space-y-4 text-sm sm:text-base text-slate-300 leading-relaxed">
              <p>
                Urban flooding develops rapidly when intense rainfall overwhelms
                local drainage corridors. This platform gives civic operators and
                community responders a straightforward workspace to log four
                essential observations—Location, Rainfall, Water Level, and
                Weather Condition—and immediately receive an AI-assisted risk
                estimate.
              </p>
              <p className="text-slate-400 text-sm">
                Every submission is stored in Local Demo Storage with its
                timestamp and risk assessment so teams can monitor trends,
                review Medium and High risk advisories, and export records. All
                outputs are clearly marked as prototype estimates rather than
                official government warnings or live external sensor feeds.
              </p>
            </div>
          </div>
        </section>

        {/* Key Features */}
        <section
          id="features"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14"
        >
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-cyan-300 tracking-wide">
              Key Capabilities
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              Built for clarity during high-pressure weather events
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <button
                  key={feature.title}
                  type="button"
                  data-cursor-interactive="true"
                  onClick={() => onOpenDashboard(feature.section)}
                  className={`${feature.span} text-left glass-panel glass-panel-hover rounded-2xl p-6 flex flex-col justify-between gap-5 group focus-visible:outline-2 focus-visible:outline-cyan-400`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <span className="text-xs font-mono font-semibold text-cyan-300">
                        {feature.num}
                      </span>
                      <div className="h-10 w-10 rounded-xl bg-cyan-400/10 border border-cyan-400/25 flex items-center justify-center text-cyan-300 group-hover:bg-cyan-400/20 transition-colors">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                    </div>
                    <h3 className="text-lg font-bold text-white group-hover:text-cyan-200 transition-colors">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 group-hover:translate-x-0.5 transition-transform">
                    <span>Open in Platform</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section
          id="workflow"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-14"
        >
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold text-cyan-300 tracking-wide">
              How It Works
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance">
              Four streamlined steps from observation to action
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WORKFLOW_STEPS.map((item, idx) => (
              <div
                key={item.step}
                data-cursor-interactive="true"
                className="glass-panel glass-panel-hover rounded-2xl p-6 relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/15 border border-cyan-400/30 font-mono text-sm font-semibold text-cyan-300">
                      {item.step}
                    </span>
                    {idx < WORKFLOW_STEPS.length - 1 && (
                      <ArrowRight
                        className="hidden lg:block h-4 w-4 text-cyan-400/80 animate-flow-arrow"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Call to Action */}
        <section
          id="cta"
          className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-20"
        >
          <div className="glass-panel rounded-2xl p-8 sm:p-12 text-center relative overflow-hidden">
            <div
              className="pointer-events-none absolute inset-0 opacity-40"
              style={{
                background:
                  "radial-gradient(circle at 50% 0%, rgba(34, 211, 238, 0.22), transparent 65%)",
              }}
              aria-hidden="true"
            />
            <div className="relative z-10 max-w-2xl mx-auto">
              <ShieldAlert
                className="h-8 w-8 text-cyan-300 mx-auto mb-4"
                aria-hidden="true"
              />
              <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight text-balance">
                Be Prepared Before Flooding Happens
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300">
                Launch the interactive dashboard to analyze current rainfall and
                water-level conditions, review safety steps, and manage your
                saved flood records.
              </p>
              <div className="mt-7">
                <button
                  type="button"
                  onClick={() => onOpenDashboard("dashboard")}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-7 py-3 text-sm font-semibold text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.34)] hover:shadow-[0_0_38px_rgba(34,211,238,0.52)] hover:brightness-105 transition-all whitespace-nowrap"
                >
                  <span>Open Dashboard</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 border-t border-cyan-400/15 bg-[#040B1A]/90">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-xs text-slate-400">
          <div>
            <p className="font-semibold text-slate-200">
              AI-Assisted Urban Flood Management &amp; Emergency Response Platform
            </p>
            <p className="mt-1">
              Prototype estimates only — not an official flood warning or live
              sensor feed. Uses Local Demo Storage.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => scrollToSection("about")}
              className="hover:text-cyan-300 transition-colors"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => scrollToSection("features")}
              className="hover:text-cyan-300 transition-colors"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => onOpenDashboard("dashboard")}
              className="text-cyan-300 hover:text-cyan-200 font-semibold transition-colors"
            >
              Open Dashboard
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
