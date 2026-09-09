import { scoreTier } from "@/lib/audit-types";

const TOKEN_COLOR: Record<string, string> = {
  critical: "var(--sev-critical)",
  medium: "var(--sev-medium)",
  low: "var(--sev-low)",
  pass: "var(--pass)",
};

export function ComplianceScore({ score }: { score: number }) {
  const tier = scoreTier(score);
  const color = TOKEN_COLOR[tier.token] ?? "var(--primary)";
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(Math.max(score, 0), 100) / 100);

  return (
    <div className="flex items-center gap-6 rounded-lg border border-border bg-card p-5">
      <div className="relative size-32 shrink-0">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="var(--muted)"
            strokeWidth="10"
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-[stroke-dashoffset] duration-1000 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-3xl font-semibold tabular-nums" style={{ color }}>
            {score}%
          </span>
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Score</span>
        </div>
      </div>

      <div className="min-w-0">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Compliance Score</p>
        <p className="mt-1 text-xl font-semibold" style={{ color }}>
          {tier.label}
        </p>
        <ul className="mt-3 space-y-1 font-mono text-[11px] text-muted-foreground">
          <li>0–49% Critical</li>
          <li>50–79% Needs Attention</li>
          <li>80–99% Mostly Compliant</li>
          <li>100% Compliant</li>
        </ul>
      </div>
    </div>
  );
}
