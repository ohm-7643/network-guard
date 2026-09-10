import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { AuditReport, Severity } from "@/lib/audit-types";
import { SEVERITY_ORDER } from "@/lib/audit-types";
import { FindingCard } from "./FindingCard";

type StatusFilter = "all" | "failed" | "passed";

export function FindingsList({ report }: { report: AuditReport }) {
  const [status, setStatus] = useState<StatusFilter>("all");
  const [severities, setSeverities] = useState<Severity[]>([]);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return report.findings.filter((f) => {
      if (status === "failed" && f.status !== "FAIL") return false;
      if (status === "passed" && f.status !== "PASS") return false;
      if (severities.length && !severities.includes(f.severity)) return false;
      if (query) {
        const q = query.toLowerCase();
        if (!`${f.rule} ${f.message} ${f.rule_id} ${f.framework} ${f.evidence}`.toLowerCase().includes(q))
          return false;
      }
      return true;
    });
  }, [report.findings, status, severities, query]);

  const toggleSeverity = (sev: Severity) =>
    setSeverities((prev) => (prev.includes(sev) ? prev.filter((s) => s !== sev) : [...prev, sev]));

  const chip = (active: boolean) =>
    `rounded border px-2.5 py-1 font-mono text-[11px] transition-colors ${
      active
        ? "border-primary/50 bg-primary/10 text-primary"
        : "border-border bg-card text-muted-foreground hover:text-foreground"
    }`;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "failed", "passed"] as StatusFilter[]).map((s) => (
          <button key={s} type="button" onClick={() => setStatus(s)} className={chip(status === s)}>
            {s.toUpperCase()} ·{" "}
            {s === "all"
              ? report.findings.length
              : s === "failed"
                ? report.failed
                : report.passed}
          </button>
        ))}

        <span className="mx-1 h-5 w-px bg-border" />

        {SEVERITY_ORDER.map((sev) => (
          <button
            key={sev}
            type="button"
            onClick={() => toggleSeverity(sev)}
            className={chip(severities.includes(sev))}
          >
            {sev}
          </button>
        ))}

        <div className="ml-auto flex items-center gap-2 rounded border border-border bg-card px-2.5 py-1">
          <Search className="size-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search findings"
            className="w-40 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
          />
        </div>
      </div>

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
            No findings match the current filters.
          </p>
        ) : (
          filtered.map((f) => <FindingCard key={f.rule_id} finding={f} />)
        )}
      </div>
    </section>
  );
}
