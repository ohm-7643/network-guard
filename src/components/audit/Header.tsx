import { ShieldCheck, Settings2, Plug, PlugZap, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  apiUrl: string;
  connected: boolean | null;
  demoMode: boolean;
  onToggleDemo: (value: boolean) => void;
  onOpenSettings: () => void;
  onNewAudit: () => void;
}

export function Header({
  apiUrl,
  connected,
  demoMode,
  onToggleDemo,
  onOpenSettings,
  onNewAudit,
}: HeaderProps) {
  const statusLabel = demoMode
    ? "Demo mode"
    : connected === null
      ? "Checking endpoint"
      : connected
        ? "Backend reachable"
        : "Backend unreachable";

  const dotClass = demoMode
    ? "bg-sev-medium"
    : connected === null
      ? "bg-muted-foreground"
      : connected
        ? "bg-pass"
        : "bg-destructive";

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-6 py-3">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded border border-border bg-card">
            <ShieldCheck className="size-5 text-primary" />
          </span>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="rounded border border-primary/40 bg-primary/10 px-1.5 py-0.5 font-mono text-[11px] tracking-widest text-primary">
                SIH26155
              </span>
            </div>
            <h1 className="mt-0.5 text-sm font-semibold tracking-tight">
              Network Security Compliance Auditor
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px]">
          <span className="rounded border border-pass/40 bg-pass/10 px-2 py-1 font-medium text-pass">
            Cisco IOS · Active
          </span>
          <span className="rounded border border-pass/40 bg-pass/10 px-2 py-1 font-medium text-pass">
            Juniper Junos · Active
          </span>
          <span className="rounded border border-border bg-muted px-2 py-1 text-muted-foreground">
            Arista EOS · Coming Soon
          </span>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSettings}
            title={apiUrl}
            className="flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground"
          >
            <span className={`size-2 rounded-full ${dotClass}`} />
            {statusLabel}
          </button>

          <Button
            variant={demoMode ? "default" : "outline"}
            size="sm"
            onClick={() => onToggleDemo(!demoMode)}
            className="gap-2 text-xs"
          >
            {demoMode ? <PlugZap className="size-3.5" /> : <Plug className="size-3.5" />}
            Demo mode
          </Button>

          <Button variant="outline" size="sm" onClick={onOpenSettings} className="gap-2 text-xs">
            <Settings2 className="size-3.5" />
            Connection
          </Button>

          <Button size="sm" onClick={onNewAudit} className="gap-2 text-xs">
            <RotateCcw className="size-3.5" />
            New Audit
          </Button>
        </div>
      </div>
    </header>
  );
}
