import { useRef, useState } from "react";
import { FileCode2, UploadCloud, X, Play, FlaskConical, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/audit-api";

interface FileDropzoneProps {
  file: File | null;
  onSelect: (file: File | null) => void;
  onRun: () => void;
  onLoadSample: (kind: "insecure" | "secure") => void;
  busy: boolean;
}

export function FileDropzone({ file, onSelect, onRun, onLoadSample, busy }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-5 py-3">
        <h2 className="text-sm font-semibold tracking-tight">Configuration Upload</h2>
        <span className="font-mono text-[11px] text-muted-foreground">.cfg · .txt · max 5 MB</span>
      </div>

      <div className="space-y-4 p-5">
        <div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) onSelect(dropped);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-md border border-dashed px-6 py-12 text-center transition-colors ${
            dragging
              ? "border-primary bg-primary/5"
              : "border-border bg-surface hover:border-primary/50"
          }`}
        >
          <UploadCloud className="size-8 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium">Drop a device configuration here</p>
            <p className="mt-1 text-xs text-muted-foreground">
              or click to browse — running-config exports from Cisco IOS
            </p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".cfg,.txt"
            className="hidden"
            onChange={(e) => onSelect(e.target.files?.[0] ?? null)}
          />
        </div>

        {file && (
          <div className="flex items-center gap-3 rounded-md border border-border bg-surface px-4 py-3">
            <FileCode2 className="size-5 shrink-0 text-primary" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{file.name}</p>
              <p className="font-mono text-[11px] text-muted-foreground">
                {formatBytes(file.size)} · {file.type || "text/plain"}
              </p>
            </div>
            <button
              type="button"
              aria-label="Clear selected file"
              onClick={() => {
                onSelect(null);
                if (inputRef.current) inputRef.current.value = "";
              }}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={onRun} disabled={!file || busy} className="gap-2">
            <Play className="size-4" />
            Run Security Audit
          </Button>
          <Button
            variant="outline"
            onClick={() => onLoadSample("insecure")}
            disabled={busy}
            className="gap-2"
          >
            <FlaskConical className="size-4" />
            Insecure Config (4 issues)
          </Button>
          <Button
            variant="outline"
            onClick={() => onLoadSample("secure")}
            disabled={busy}
            className="gap-2"
          >
            <ShieldCheck className="size-4" />
            Secure Config
          </Button>
        </div>
      </div>
    </section>
  );
}
