import type { AuditReport, Severity } from "@/lib/audit-types";
import { SEVERITY_ORDER } from "@/lib/audit-types";

const SEV_CLASS: Record<Severity, string> = {
  CRITICAL: "text-sev-critical border-sev-critical/40 bg-sev-critical/10",
  HIGH: "text-sev-high border-sev-high/40 bg-sev-high/10",
  MEDIUM: "text-sev-medium border-sev-medium/40 bg-sev-medium/10",
  LOW: "text-sev-low border-sev-low/40 bg-sev-low/10",
};

function Metric({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card px-4 py-3">
      <p className="text-[11px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className={`mt-1 font-mono text-2xl font-semibold tabular-nums ${accent ?? ""}`}>
        {value}
      </p>
    </div>
  );
}

export function SummaryCards({ report }: { report: AuditReport }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Metric label="Total rules" value={report.totalRules} />
        <Metric label="Passed" value={report.passed} accent="text-pass" />
        <Metric label="Failed" value={report.failed} accent="text-destructive" />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {SEVERITY_ORDER.map((sev) => (
          <div key={sev} className={`rounded-lg border px-4 py-3 ${SEV_CLASS[sev]}`}>
            <p className="text-[11px] uppercase tracking-widest opacity-80">{sev}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
              {report.severityCounts[sev]}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
