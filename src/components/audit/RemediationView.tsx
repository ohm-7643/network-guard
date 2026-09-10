import { ListChecks, Terminal, FileSearch, Wrench } from "lucide-react";
import type { AuditReport, Finding, Severity } from "@/lib/audit-types";
import { SEVERITY_ORDER } from "@/lib/audit-types";
import { CopyCliButton } from "./CopyCliButton";

const SEV_CLASS: Record<Severity, string> = {
  CRITICAL: "text-sev-critical border-sev-critical/40 bg-sev-critical/10",
  HIGH: "text-sev-high border-sev-high/40 bg-sev-high/10",
  MEDIUM: "text-sev-medium border-sev-medium/40 bg-sev-medium/10",
  LOW: "text-sev-low border-sev-low/40 bg-sev-low/10",
};

export function RemediationView({ report }: { report: AuditReport }) {
  const actions = report.findings.filter((f) => f.status === "FAIL");

  const groups = SEVERITY_ORDER.map((sev) => ({
    severity: sev,
    items: actions.filter((a) => a.severity === sev),
  })).filter((g) => g.items.length > 0);

  const combinedCli = actions
    .filter((a) => a.cli_remediation)
    .map((a) => `! ${a.rule_id} — ${a.rule}\n${a.cli_remediation}`)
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
          Action Plan · {actions.length} failed controls
        </h3>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <Stat label="Total Failed" value={actions.length} className="border-destructive/40 bg-destructive/10 text-destructive" />
          {SEVERITY_ORDER.map((sev) => (
            <Stat
              key={sev}
              label={sev}
              value={report.findings.filter((f) => f.status === "FAIL" && f.severity === sev).length}
              className={SEV_CLASS[sev]}
            />
          ))}
        </div>
      </div>

      {groups.map((group) => (
        <div key={group.severity} className="rounded-lg border border-border bg-card p-5">
          <h3 className="flex items-center gap-2">
            <span
              className={`rounded border px-2 py-0.5 font-mono text-[11px] ${SEV_CLASS[group.severity]}`}
            >
              {group.severity}
            </span>
            <span className="text-sm font-semibold">{group.items.length} control(s)</span>
          </h3>
          <ol className="mt-4 space-y-4">
            {group.items.map((a, i) => (
              <ActionItem key={a.rule_id} index={i + 1} finding={a} />
            ))}
          </ol>
        </div>
      ))}

      {combinedCli && (
        <div className="rounded-lg border border-border bg-card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Terminal className="size-4 text-primary" />
              Consolidated Cisco IOS configuration script
            </h3>
            <CopyCliButton text={`configure terminal\n!\n${combinedCli}\n!\nend\nwrite memory`} label="Copy Script" />
          </div>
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

function Stat({ label, value, className }: { label: string; value: number; className: string }) {
  return (
    <div className={`rounded border px-3 py-2 ${className}`}>
      <p className="font-mono text-lg font-semibold">{value}</p>
      <p className="font-mono text-[10px] uppercase tracking-wider opacity-80">{label}</p>
    </div>
  );
}

function ActionItem({ finding, index }: { finding: Finding; index: number }) {
  return (
    <li className="flex gap-3 border-b border-border pb-4 last:border-0 last:pb-0">
      <span className="mt-0.5 font-mono text-xs text-muted-foreground">
        {String(index).padStart(2, "0")}
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded border border-primary/40 bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] text-primary">
            {finding.rule_id}
          </span>
          <span className="text-sm font-medium">{finding.rule}</span>
          <span
            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${SEV_CLASS[finding.severity]}`}
          >
            {finding.severity}
          </span>
          {finding.framework && (
            <span className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              {finding.framework}
            </span>
          )}
        </div>

        <p className="text-sm text-muted-foreground">
          <span className="text-[11px] uppercase tracking-widest text-destructive">Why it failed · </span>
          {finding.message}
        </p>

        {finding.evidence && (
          <div>
            <p className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-muted-foreground">
              <FileSearch className="size-3" /> Evidence
            </p>
            <pre className="mt-1 overflow-x-auto rounded border border-border bg-background p-2.5 font-mono text-[11px]">
              {finding.evidence}
            </pre>
          </div>
        )}

        {finding.recommendation && (
          <div className="rounded-md border border-primary/30 bg-primary/5 p-3">
            <p className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-primary">
              <Wrench className="size-3" /> Recommended fix
            </p>
            <p className="mt-1 text-sm">{finding.recommendation}</p>
          </div>
        )}

        {finding.cli_remediation && (
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-destructive">
                <Terminal className="size-3" /> Cisco IOS CLI remediation
              </p>
              <CopyCliButton text={finding.cli_remediation} />
            </div>
            <pre className="mt-1 overflow-x-auto rounded border border-destructive/30 bg-background p-2.5 font-mono text-[11px] leading-relaxed">
              {finding.cli_remediation}
            </pre>
          </div>
        )}
      </div>
    </li>
  );
}
