import { AlertTriangle, CheckCircle2, ShieldAlert } from "lucide-react";
import { RiskLevel } from "../types/flood";

interface RiskBadgeProps {
  level: RiskLevel;
  size?: "sm" | "md";
}

export function RiskBadge({ level, size = "sm" }: RiskBadgeProps) {
  const styles: Record<RiskLevel, string> = {
    Low: "bg-teal-950/75 text-teal-300 border-teal-400/35",
    Medium: "bg-amber-950/75 text-amber-300 border-amber-400/35",
    High: "bg-red-950/75 text-red-300 border-red-400/40",
  };

  const Icon =
    level === "High"
      ? ShieldAlert
      : level === "Medium"
      ? AlertTriangle
      : CheckCircle2;

  const sizeClass =
    size === "md"
      ? "px-3 py-1.5 text-sm font-semibold gap-2"
      : "px-2.5 py-1 text-xs font-semibold gap-1.5";

  return (
    <span
      className={`inline-flex items-center rounded-md border whitespace-nowrap shrink-0 ${styles[level]} ${sizeClass}`}
    >
      <Icon
        className={size === "md" ? "h-4 w-4" : "h-3.5 w-3.5"}
        aria-hidden="true"
      />
      <span>{level} Risk</span>
    </span>
  );
}
