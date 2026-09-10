import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyCliButton({ text, label = "Copy CLI" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(t);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      document.body.removeChild(area);
    }
    setCopied(true);
  };

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className={`no-print inline-flex items-center gap-1.5 rounded border px-2 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors ${
        copied
          ? "border-pass/50 bg-pass/10 text-pass"
          : "border-border bg-card text-muted-foreground hover:text-foreground"
      }`}
    >
      {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
      {copied ? "Copied" : label}
    </button>
  );
}
