import { normalizeReport, type AuditReport, type Vendor } from "./audit-types";

const STORAGE_KEY = "sih26155.apiBaseUrl";
const LEGACY_KEY = "sih26155.apiUrl";

function stripEndpoint(url: string): string {
  return url
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/audit\/(cisco|juniper|arista)$/i, "")
    .replace(/\/+$/, "");
}

function envBase(): string {
  const fromEnv = import.meta.env["VITE_API_URL"] as string | undefined;
  if (fromEnv && fromEnv.trim()) return stripEndpoint(fromEnv);
  if (typeof window !== "undefined" && import.meta.env.PROD) return window.location.origin;
  return "http://127.0.0.1:8000";
}

export const DEFAULT_API_BASE_URL = envBase();
/** Backwards-compatible alias. */
export const DEFAULT_API_URL = DEFAULT_API_BASE_URL;

export function getApiBaseUrl(): string {
  if (typeof window === "undefined") return DEFAULT_API_BASE_URL;
  const stored =
    window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_KEY);
  if (!stored) return DEFAULT_API_BASE_URL;
  const cleaned = stripEndpoint(stored);
  return cleaned || DEFAULT_API_BASE_URL;
}

export function setApiBaseUrl(url: string) {
  if (typeof window === "undefined") return;
  const cleaned = stripEndpoint(url);
  window.localStorage.removeItem(LEGACY_KEY);
  if (cleaned) window.localStorage.setItem(STORAGE_KEY, cleaned);
  else window.localStorage.removeItem(STORAGE_KEY);
}

export function auditEndpoint(vendor: Vendor, base = getApiBaseUrl()): string {
  return `${stripEndpoint(base)}/audit/${vendor}`;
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

export const VENDOR_EXTENSIONS: Record<Vendor, string[]> = {
  cisco: [".cfg", ".txt"],
  juniper: [".conf", ".txt"],
  arista: [".cfg", ".txt"],
};

export function validateFile(file: File, vendor: Vendor = "cisco"): string | null {
  const allowed = VENDOR_EXTENSIONS[vendor] ?? VENDOR_EXTENSIONS.cisco;
  const lower = file.name.toLowerCase();
  if (!allowed.some((ext) => lower.endsWith(ext))) {
    const vendorLabel =
      vendor === "cisco" ? "Cisco IOS" : vendor === "juniper" ? "Juniper Junos" : "Arista EOS";
    return `Unsupported file type for ${vendorLabel}. Upload a ${allowed.join(" or ")} configuration file.`;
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

export async function runAudit(
  file: File,
  vendor: Vendor = "cisco",
  base = getApiBaseUrl(),
): Promise<AuditReport> {
  const url = auditEndpoint(vendor, base);
  const form = new FormData();
  // Never set Content-Type manually — the browser adds the multipart boundary.
  form.append("file", file, file.name);

  let response: Response;
  try {
    response = await fetch(url, { method: "POST", body: form });
  } catch {
    throw new AuditError(
      "network",
      "Backend unavailable. Check that the FastAPI server is running and the API URL is correct.",
      { detail: url },
    );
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

/** GET {base}/ — expects { message: "SIH26155 Backend is running!" } */
export async function pingApi(base = getApiBaseUrl()): Promise<boolean> {
  try {
    const res = await fetch(`${stripEndpoint(base)}/`, { method: "GET" });
    return res.ok;
  } catch {
    return false;
  }
}
