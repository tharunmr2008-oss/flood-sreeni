export function GlowingCityMap() {
  return (
    <div
      data-cursor-interactive="true"
      className="glass-panel glass-panel-hover rounded-2xl p-5 sm:p-6 relative overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <p className="text-xs font-semibold text-cyan-300 tracking-wide">
            Urban Drainage &amp; Basin Schematic
          </p>
          <p className="text-sm font-medium text-slate-200 mt-0.5">
            Simulated Risk Zone Topology
          </p>
        </div>
        <span className="text-xs font-mono text-slate-400">
          Prototype Preview
        </span>
      </div>

      <div className="relative rounded-xl border border-cyan-400/20 bg-[#050E22]/90 overflow-hidden aspect-[4/3]">
        <svg
          viewBox="0 0 480 360"
          className="w-full h-full"
          role="img"
          aria-label="Stylized glowing urban flood risk map showing river corridor, city grid, and risk zones"
        >
          <defs>
            <radialGradient id="cityGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.22" />
              <stop offset="65%" stopColor="#0284C7" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#040B1A" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="riverFlow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.35" />
              <stop offset="50%" stopColor="#22D3EE" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.45" />
            </linearGradient>
            <filter id="cyanSoftGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect width="480" height="360" fill="#050E22" />
          <rect width="480" height="360" fill="url(#cityGlow)" />

          {/* Urban Street Grid */}
          <g stroke="#1E3A5F" strokeWidth="1" opacity="0.6">
            <line x1="0" y1="60" x2="480" y2="60" />
            <line x1="0" y1="120" x2="480" y2="120" />
            <line x1="0" y1="180" x2="480" y2="180" />
            <line x1="0" y1="240" x2="480" y2="240" />
            <line x1="0" y1="300" x2="480" y2="300" />
            <line x1="80" y1="0" x2="80" y2="360" />
            <line x1="160" y1="0" x2="160" y2="360" />
            <line x1="240" y1="0" x2="240" y2="360" />
            <line x1="320" y1="0" x2="320" y2="360" />
            <line x1="400" y1="0" x2="400" y2="360" />
          </g>

          {/* City Blocks */}
          <g fill="#0B1E3D" stroke="#1D4ED8" strokeOpacity="0.3" strokeWidth="1">
            <rect x="92" y="72" width="56" height="36" rx="4" />
            <rect x="172" y="72" width="56" height="36" rx="4" />
            <rect x="252" y="72" width="56" height="36" rx="4" />
            <rect x="92" y="132" width="56" height="36" rx="4" />
            <rect x="252" y="192" width="56" height="36" rx="4" />
            <rect x="332" y="132" width="56" height="36" rx="4" />
            <rect x="332" y="252" width="56" height="36" rx="4" />
            <rect x="172" y="252" width="56" height="36" rx="4" />
          </g>

          {/* Glowing River / Stormwater Corridor */}
          <path
            d="M -10 295 C 95 275, 130 215, 215 190 C 295 166, 330 110, 490 78"
            fill="none"
            stroke="#0284C7"
            strokeOpacity="0.28"
            strokeWidth="26"
            strokeLinecap="round"
          />
          <path
            d="M -10 295 C 95 275, 130 215, 215 190 C 295 166, 330 110, 490 78"
            fill="none"
            stroke="url(#riverFlow)"
            strokeWidth="5"
            strokeLinecap="round"
            filter="url(#cyanSoftGlow)"
          />

          {/* Secondary Drainage Tributaries */}
          <path
            d="M 120 45 C 145 105, 175 145, 215 190"
            fill="none"
            stroke="#38BDF8"
            strokeOpacity="0.45"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <path
            d="M 355 320 C 330 260, 295 220, 255 178"
            fill="none"
            stroke="#2DD4BF"
            strokeOpacity="0.45"
            strokeWidth="2"
            strokeDasharray="4 4"
          />

          {/* Risk Zone Nodes */}
          {/* High Risk Zone */}
          <g transform="translate(215, 190)">
            <circle r="34" fill="#EF4444" fillOpacity="0.14" stroke="#F87171" strokeOpacity="0.45" strokeWidth="1" />
            <circle r="16" fill="#EF4444" fillOpacity="0.25" />
            <circle r="5" fill="#FCA5A5" filter="url(#cyanSoftGlow)" />
            <text x="16" y="-16" fill="#FECACA" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="600">
              High Runoff Zone
            </text>
          </g>

          {/* Medium Risk Zone */}
          <g transform="translate(345, 118)">
            <circle r="26" fill="#F59E0B" fillOpacity="0.14" stroke="#FBBF24" strokeOpacity="0.45" strokeWidth="1" />
            <circle r="5" fill="#FCD34D" />
            <text x="-82" y="-14" fill="#FDE68A" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="600">
              Medium Basin
            </text>
          </g>

          {/* Low Risk Zone */}
          <g transform="translate(115, 260)">
            <circle r="22" fill="#14B8A6" fillOpacity="0.14" stroke="#2DD4BF" strokeOpacity="0.45" strokeWidth="1" />
            <circle r="4.5" fill="#5EEAD4" />
            <text x="14" y="20" fill="#99F6E4" fontSize="10" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="600">
              Low Risk Corridor
            </text>
          </g>
        </svg>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-red-400" aria-hidden="true" />
            High Risk
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" aria-hidden="true" />
            Medium Risk
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-teal-400" aria-hidden="true" />
            Low Risk
          </span>
        </div>
        <span className="text-slate-400">
          Illustrative city layout · Uses your submitted data in dashboard
        </span>
      </div>
    </div>
  );
}
