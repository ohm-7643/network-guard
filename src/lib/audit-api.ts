import { normalizeReport, type AuditReport } from "./audit-types";

const STORAGE_KEY = "sih26155.apiUrl";
export const DEFAULT_API_URL =
  (import.meta.env["VITE_API_URL"] as string | undefined) ?? "http://127.0.0.1:8000/audit/cisco";

export function getApiUrl(): string {
  if (typeof window === "undefined") return DEFAULT_API_URL;
  return window.localStorage.getItem(STORAGE_KEY) ?? DEFAULT_API_URL;
}

export function setApiUrl(url: string) {
  if (typeof window === "undefined") return;
  if (url.trim()) window.localStorage.setItem(STORAGE_KEY, url.trim());
  else window.localStorage.removeItem(STORAGE_KEY);
}

export class AuditError extends Error {
  kind: "network" | "http" | "parse";
  status?: number | undefined;
  detail?: string | undefined;

  constructor(
    kind: "network" | "http" | "parse",
    message: string,
    opts: { status?: number; detail?: string } = {},
  ) {
    super(message);
    this.name = "AuditError";
    this.kind = kind;
    this.status = opts.status;
    this.detail = opts.detail;
  }
}

export const ALLOWED_EXTENSIONS = [".cfg", ".txt"];

export function validateFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  if (!ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    return `Unsupported file type. Upload a .cfg or .txt configuration file.`;
  }
  if (file.size === 0) return "The selected file is empty.";
  if (file.size > 5 * 1024 * 1024) return "File is larger than 5 MB.";
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export async function runAudit(file: File, url = getApiUrl()): Promise<AuditReport> {
  const form = new FormData();
  // Never set Content-Type manually — the browser adds the multipart boundary.
  form.append("file", file, file.name);

  let response: Response;
  try {
    response = await fetch(url, { method: "POST", body: form });
  } catch {
    throw new AuditError("network", "Cannot reach the audit backend.", { detail: url });
  }

  const text = await response.text();

  if (!response.ok) {
    let detail = text.slice(0, 500);
    try {
      const parsed = JSON.parse(text) as { detail?: unknown; message?: unknown };
      const d = parsed.detail ?? parsed.message;
      if (d) detail = typeof d === "string" ? d : JSON.stringify(d);
    } catch {
      /* keep raw text */
    }
    throw new AuditError("http", `Backend returned HTTP ${response.status}.`, {
      status: response.status,
      detail,
    });
  }

  try {
    return normalizeReport(JSON.parse(text));
  } catch {
    throw new AuditError("parse", "The backend response was not valid JSON.", {
      detail: text.slice(0, 300),
    });
  }
}

export async function pingApi(url = getApiUrl()): Promise<boolean> {
  try {
    const origin = new URL(url).origin;
    await fetch(`${origin}/docs`, { method: "GET", mode: "no-cors" });
    return true;
  } catch {
    return false;
  }
}
