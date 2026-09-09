import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";

const STEPS = [
  "Reading configuration",
  "Parsing network settings",
  "Checking security rules against CIS benchmarks",
  "Generating compliance report",
];

export function AuditProgress() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActive((s) => (s < STEPS.length - 1 ? s + 1 : s));
    }, 900);
    return () => window.clearInterval(timer);
  }, []);

  const pct = Math.round(((active + 1) / STEPS.length) * 100);

  return (
    <section className="rounded-lg border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight">Audit in progress</h2>
        <span className="font-mono text-xs text-muted-foreground">{pct}%</span>
      </div>

      <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-700 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>

      <ol className="mt-5 space-y-3">
        {STEPS.map((step, i) => {
          const done = i < active;
          const current = i === active;
          return (
            <li key={step} className="flex items-center gap-3 text-sm">
              <span
                className={`flex size-5 items-center justify-center rounded-full border ${
                  done
                    ? "border-pass/50 bg-pass/15 text-pass"
                    : current
                      ? "border-primary/50 bg-primary/10 text-primary"
                      : "border-border text-muted-foreground"
                }`}
              >
                {done ? (
                  <Check className="size-3" />
                ) : current ? (
                  <Loader2 className="size-3 animate-spin" />
                ) : (
                  <span className="size-1.5 rounded-full bg-current" />
                )}
              </span>
              <span className={done || current ? "text-foreground" : "text-muted-foreground"}>
                {step}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
