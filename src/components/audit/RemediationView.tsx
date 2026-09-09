import { ListChecks, Terminal } from "lucide-react";
import type { AuditReport, Severity } from "@/lib/audit-types";
import { SEVERITY_ORDER } from "@/lib/audit-types";

const SEV_CLASS: Record<Severity, string> = {
  CRITICAL: "text-sev-critical border-sev-critical/40 bg-sev-critical/10",
  HIGH: "text-sev-high border-sev-high/40 bg-sev-high/10",
  MEDIUM: "text-sev-medium border-sev-medium/40 bg-sev-medium/10",
  LOW: "text-sev-low border-sev-low/40 bg-sev-low/10",
};

export function RemediationView({ report }: { report: AuditReport }) {
  const actions = report.findings
    .filter((f) => f.status === "FAIL")
    .sort((a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity));

  const combinedCli = actions
    .filter((a) => a.cli)
    .map((a) => `! ${a.id} — ${a.rule}\n${a.cli}`)
    .join("\n!\n");

  if (actions.length === 0) {
    return (
      <div className="rounded-lg border border-pass/40 bg-pass/10 px-4 py-10 text-center text-sm text-pass">
        No remediation required — every evaluated rule passed.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border bg-card p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <ListChecks className="size-4 text-primary" />
          Action Plan · {actions.length} items
        </h3>
        <ol className="mt-4 space-y-3">
          {actions.map((a, i) => (
            <li key={a.id} className="flex gap-3 border-b border-border pb-3 last:border-0 last:pb-0">
              <span className="mt-0.5 font-mono text-xs text-muted-foreground">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium">{a.rule}</span>
                  <span
                    className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${SEV_CLASS[a.severity]}`}
                  >
                    {a.severity}
                  </span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{a.recommendation ?? a.message}</p>
                {a.cli && (
                  <pre className="mt-2 overflow-x-auto rounded border border-border bg-background p-2.5 font-mono text-[11px]">
                    {a.cli}
                  </pre>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {combinedCli && (
        <div className="rounded-lg border border-border bg-card p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Terminal className="size-4 text-primary" />
            Consolidated Cisco IOS configuration script
          </h3>
          <pre className="mt-3 max-h-96 overflow-auto rounded border border-border bg-background p-3 font-mono text-[11px] leading-relaxed">
{`configure terminal
!
${combinedCli}
!
end
write memory`}
          </pre>
        </div>
      )}
    </div>
  );
}
