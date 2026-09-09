import { AlertTriangle, X } from "lucide-react";
import { AuditError } from "@/lib/audit-api";

interface ErrorAlertProps {
  error: unknown;
  apiUrl: string;
  onDismiss: () => void;
  onOpenSettings: () => void;
  onDemoMode: () => void;
}

export function ErrorAlert({
  error,
  apiUrl,
  onDismiss,
  onOpenSettings,
  onDemoMode,
}: ErrorAlertProps) {
  const isAudit = error instanceof AuditError;
  const title = isAudit
    ? error.kind === "network"
      ? "Cannot reach the audit backend"
      : error.kind === "http"
        ? `Backend error (HTTP ${error.status})`
        : "Unexpected backend response"
    : "Audit failed";
  const message = error instanceof Error ? error.message : String(error);
  const detail = isAudit ? error.detail : undefined;

  return (
    <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-destructive">{title}</p>
          <p className="mt-1 text-sm text-foreground">{message}</p>
          {detail && (
            <pre className="mt-2 overflow-x-auto rounded border border-border bg-background p-2 font-mono text-[11px] text-muted-foreground">
              {detail}
            </pre>
          )}

          {isAudit && error.kind === "network" && (
            <div className="mt-3 rounded border border-border bg-background p-3">
              <p className="text-xs text-muted-foreground">
                Start the FastAPI service, then retry. Endpoint in use:{" "}
                <span className="font-mono text-foreground">{apiUrl}</span>
              </p>
              <pre className="mt-2 overflow-x-auto font-mono text-[11px] text-foreground">
                {`uvicorn main:app --reload --host 127.0.0.1 --port 8000`}
              </pre>
              <p className="mt-2 text-xs text-muted-foreground">
                Also confirm CORS allows this origin (CORSMiddleware with allow_origins=["*"]).
              </p>
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={onOpenSettings}
              className="rounded border border-border bg-card px-2.5 py-1.5 transition-colors hover:bg-accent"
            >
              Change endpoint
            </button>
            <button
              type="button"
              onClick={onDemoMode}
              className="rounded border border-border bg-card px-2.5 py-1.5 transition-colors hover:bg-accent"
            >
              Continue in demo mode
            </button>
          </div>
        </div>
        <button
          type="button"
          aria-label="Dismiss error"
          onClick={onDismiss}
          className="rounded p-1 text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}
