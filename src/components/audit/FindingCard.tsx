import { useState } from "react";
import { CheckCircle2, ChevronDown, XCircle, Wrench } from "lucide-react";
import type { Finding, Severity } from "@/lib/audit-types";

const SEV_CLASS: Record<Severity, string> = {
  CRITICAL: "text-sev-critical border-sev-critical/40 bg-sev-critical/10",
  HIGH: "text-sev-high border-sev-high/40 bg-sev-high/10",
  MEDIUM: "text-sev-medium border-sev-medium/40 bg-sev-medium/10",
  LOW: "text-sev-low border-sev-low/40 bg-sev-low/10",
};

export function FindingCard({ finding }: { finding: Finding }) {
  const [open, setOpen] = useState(false);
  const failed = finding.status === "FAIL";
  const expandable = Boolean(finding.recommendation || finding.cli);

  return (
    <article
      className={`rounded-lg border bg-card transition-colors ${
        failed ? "border-l-2 border-l-destructive border-border" : "border-border"
      }`}
    >
      <div className="flex items-start gap-3 p-4">
        {failed ? (
          <XCircle className="mt-0.5 size-4 shrink-0 text-destructive" />
        ) : (
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-pass" />
        )}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-medium">{finding.rule}</h3>
            <span className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              {finding.id}
            </span>
            <span
              className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                failed
                  ? "border-destructive/40 bg-destructive/10 text-destructive"
                  : "border-pass/40 bg-pass/10 text-pass"
              }`}
            >
              {finding.status}
            </span>
            <span
              className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${SEV_CLASS[finding.severity]}`}
            >
              {finding.severity}
            </span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{finding.message}</p>
        </div>

        {expandable && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ChevronDown className={`size-4 transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>

      {expandable && open && (
        <div className="space-y-3 border-t border-border bg-surface px-4 py-4">
          {finding.recommendation && (
            <div className="rounded-md border border-primary/30 bg-primary/5 p-3">
              <p className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-primary">
                <Wrench className="size-3" /> Recommendation
              </p>
              <p className="mt-1.5 text-sm">{finding.recommendation}</p>
            </div>
          )}
          {finding.cli && (
            <pre className="overflow-x-auto rounded-md border border-border bg-background p-3 font-mono text-xs leading-relaxed text-foreground">
              {finding.cli}
            </pre>
          )}
        </div>
      )}
    </article>
  );
}
