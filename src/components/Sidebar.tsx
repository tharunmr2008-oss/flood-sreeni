import {
  Activity,
  ArrowLeft,
  BellRing,
  Database,
  Droplets,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  MapPinned,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import { AuthUser, NavSection } from "../types/flood";

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onBackToLanding: () => void;
  onLogout: () => void;
  currentUser: AuthUser;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  alertCount: number;
}

const NAV_ITEMS: {
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "monitoring", label: "Flood Monitoring", icon: Activity },
  { id: "risk-mapping", label: "Flood Risk Mapping", icon: MapPinned },
  { id: "risk-analysis", label: "Risk Analysis", icon: ShieldCheck },
  { id: "alerts", label: "Alerts", icon: BellRing },
  { id: "reports", label: "Reports", icon: FileBarChart2 },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  onBackToLanding,
  onLogout,
  currentUser,
  mobileOpen,
  onCloseMobile,
  alertCount,
}: SidebarProps) {
  const handleNavClick = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#061024]/95 backdrop-blur-xl border-r border-cyan-400/15">
      <div className="flex items-center justify-between px-5 py-5 border-b border-cyan-400/15">
        <button
          type="button"
          onClick={() => {
            onBackToLanding();
            onCloseMobile();
          }}
          className="flex items-center gap-3 min-w-0 text-left group focus-visible:outline-2 focus-visible:outline-cyan-400 rounded-lg"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.28)]">
            <Droplets className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate font-display group-hover:text-cyan-300 transition-colors">
              UrbanFlood AI
            </p>
            <p className="text-xs text-slate-400 truncate">
              Emergency Response
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800/70 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1.5" aria-label="Primary Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? "page" : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                isActive
                  ? "bg-cyan-400/15 text-cyan-200 border border-cyan-400/35 shadow-[0_0_20px_rgba(34,211,238,0.1)]"
                  : "text-slate-300 hover:bg-slate-800/60 hover:text-white border border-transparent"
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? "text-cyan-300" : "text-slate-400"
                  }`}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === "alerts" && alertCount > 0 && (
                <span className="text-xs font-mono tabular-nums font-semibold text-amber-300 bg-amber-950/70 border border-amber-400/35 rounded-md px-1.5 py-0.5">
                  {alertCount}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-3 mt-3 border-t border-cyan-400/10">
          <button
            type="button"
            onClick={() => {
              onBackToLanding();
              onCloseMobile();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-xl text-sm font-medium text-slate-400 hover:bg-slate-800/60 hover:text-cyan-200 transition-colors whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
        </div>
      </nav>

      <div className="p-4 border-t border-cyan-400/15 bg-slate-950/45 space-y-3">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-cyan-400/20 bg-slate-900/75 px-3 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <UserCheck
              className="h-4 w-4 text-cyan-300 shrink-0"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400 leading-none">
                Demo operator
              </p>
              <p className="text-xs font-semibold text-white truncate mt-1">
                {currentUser.username}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onLogout();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-400/30 bg-red-950/40 px-2.5 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-950/70 hover:border-red-400/50 transition-colors shrink-0 whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>

        <div className="flex items-start gap-2.5">
          <Database
            className="h-4 w-4 text-cyan-300 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-200">
              Local Demo Storage
            </p>
            <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
              Saved in your browser only. No cloud database is connected.
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0 z-20">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
