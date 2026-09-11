import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Download, Printer, Server, Clock, ShieldCheck, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Header } from "@/components/audit/Header";
import { FileDropzone } from "@/components/audit/FileDropzone";
import { AuditProgress } from "@/components/audit/AuditProgress";
import { ComplianceScore } from "@/components/audit/ComplianceScore";
import { SummaryCards } from "@/components/audit/SummaryCards";
import { FindingsList } from "@/components/audit/FindingsList";
import { RemediationView } from "@/components/audit/RemediationView";
import { ErrorAlert } from "@/components/audit/ErrorAlert";
import { ApiSettingsModal } from "@/components/audit/ApiSettingsModal";
import {
  getApiBaseUrl,
  pingApi,
  runAudit,
  setApiBaseUrl,
  validateFile,
  AuditError,
} from "@/lib/audit-api";
import {
  buildDemoReport,
  sampleConfig,
  type SampleKind,
  type AuditReport,
  type Vendor,
} from "@/lib/audit-types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SIH26155 · Network Security Compliance Auditor" },
      {
        name: "description",
        content:
          "Audit Cisco IOS, Juniper Junos, and Arista EOS configurations against CIS benchmarks with prioritized remediation.",
      },
      { property: "og:title", content: "SIH26155 · Network Security Compliance Auditor" },
      {
        property: "og:description",
        content:
          "Upload a Cisco, Juniper, or Arista configuration and get a compliance score, severity breakdown, and CLI remediation plan.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuditorPage,
});

function AuditorPage() {
  const [apiUrl, setUrl] = useState("");
  const [connected, setConnected] = useState<boolean | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [vendor, setVendor] = useState<Vendor>("cisco");
  const [file, setFile] = useState<File | null>(null);
  const [scanning, setScanning] = useState(false);
  const [report, setReport] = useState<AuditReport | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    setUrl(getApiBaseUrl());
  }, []);

  useEffect(() => {
    if (!apiUrl) return;
    let cancelled = false;
    setConnected(null);
    void pingApi(apiUrl).then((ok) => !cancelled && setConnected(ok));
    return () => {
      cancelled = true;
    };
  }, [apiUrl]);

  const selectFile = useCallback(
    (next: File | null) => {
      setError(null);
      if (!next) {
        setFile(null);
        return;
      }
      const problem = validateFile(next, vendor);
      if (problem) {
        setFile(null);
        setError(new AuditError("parse", problem));
        return;
      }
      setFile(next);
    },
    [vendor],
  );

  const [sampleKind, setSampleKind] = useState<SampleKind>("insecure");

  const changeVendor = useCallback((next: Vendor) => {
    setVendor(next);
    setFile(null);
    setReport(null);
    setError(null);
  }, []);

  const loadSample = useCallback(
    (kind: SampleKind) => {
      setSampleKind(kind);
      const { name, body } = sampleConfig(vendor, kind);
      selectFile(new File([body], name, { type: "text/plain" }));
    },
    [selectFile, vendor],
  );

  const handleRun = useCallback(async () => {
    if (!file) return;
    setError(null);
    setReport(null);
    setScanning(true);
    const started = Date.now();

    try {
      const result = demoMode
        ? buildDemoReport(sampleKind, vendor)
        : await runAudit(file, vendor, apiUrl);
      const elapsed = Date.now() - started;
      if (elapsed < 3600) await new Promise((r) => setTimeout(r, 3600 - elapsed));
      setReport(result);
    } catch (err) {
      const elapsed = Date.now() - started;
      if (elapsed < 1200) await new Promise((r) => setTimeout(r, 1200 - elapsed));
      setError(err);
    } finally {
      setScanning(false);
    }
  }, [file, demoMode, apiUrl, sampleKind, vendor]);

  const reset = () => {
    setFile(null);
    setReport(null);
    setError(null);
    setScanning(false);
  };

  const exportJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${report.hostname}-compliance-report.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header
        apiUrl={apiUrl}
        connected={connected}
        demoMode={demoMode}
        onToggleDemo={setDemoMode}
        onOpenSettings={() => setSettingsOpen(true)}
        onNewAudit={reset}
      />

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-8">
        {!report && !scanning && (
          <section className="grid-backdrop rounded-lg border border-border bg-surface px-6 py-8">
            <h2 className="text-xl font-semibold tracking-tight">
              Multi-vendor configuration compliance audit
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Upload a device running-config. The auditor parses the configuration, evaluates it
              against CIS network benchmark controls, and returns a scored report with prioritized
              CLI remediation.
            </p>
          </section>
        )}

        {error != null && (
          <ErrorAlert
            error={error}
            apiUrl={apiUrl}
            onDismiss={() => setError(null)}
            onOpenSettings={() => setSettingsOpen(true)}
            onDemoMode={() => {
              setDemoMode(true);
              setError(null);
            }}
          />
        )}

        {scanning ? (
          <AuditProgress />
        ) : report ? (
          <ReportView report={report} onExport={exportJson} />
        ) : (
          <FileDropzone
            file={file}
            vendor={vendor}
            onVendorChange={changeVendor}
            onSelect={selectFile}
            onRun={() => void handleRun()}
            onLoadSample={loadSample}
            busy={scanning}
          />
        )}
      </main>

      <ApiSettingsModal
        open={settingsOpen}
        apiUrl={apiUrl}
        onOpenChange={setSettingsOpen}
        onSave={(next) => {
          setApiBaseUrl(next);
          setUrl(getApiBaseUrl());
        }}
      />
    </div>
  );
}

function ReportView({ report, onExport }: { report: AuditReport; onExport: () => void }) {
  const audited = new Date(report.timestamp);
  const timeLabel = Number.isNaN(audited.getTime()) ? report.timestamp : audited.toLocaleString();

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center gap-x-8 gap-y-4 rounded-lg border border-border bg-card px-5 py-4">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-muted-foreground">Hostname</p>
          <p className="mt-1 flex items-center gap-2 font-mono text-sm">
            <Server className="size-4 text-primary" />
            {report.hostname}
          </p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-widest text-muted-foreground">Vendor</p>
          <p className="mt-1 font-mono text-sm">{report.vendor}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-widest text-muted-foreground">Audited</p>
          <p className="mt-1 flex items-center gap-2 font-mono text-sm">
            <Clock className="size-4 text-muted-foreground" />
            {timeLabel}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span
            className={`flex items-center gap-2 rounded border px-3 py-1.5 text-xs font-medium ${
              report.compliant
                ? "border-pass/40 bg-pass/10 text-pass"
                : "border-destructive/40 bg-destructive/10 text-destructive"
            }`}
          >
            {report.compliant ? (
              <ShieldCheck className="size-3.5" />
            ) : (
              <ShieldAlert className="size-3.5" />
            )}
            {report.compliant ? "Compliant" : "Non-Compliant"}
          </span>
          <Button variant="outline" size="sm" onClick={onExport} className="no-print gap-2 text-xs">
            <Download className="size-3.5" />
            Export JSON
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.print()}
            className="no-print gap-2 text-xs"
          >
            <Printer className="size-3.5" />
            Print
          </Button>
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <ComplianceScore score={report.complianceScore} />
        <SummaryCards report={report} />
      </div>

      <Tabs defaultValue="findings">
        <TabsList className="no-print">
          <TabsTrigger value="findings">Findings</TabsTrigger>
          <TabsTrigger value="remediation">Remediation &amp; Action Plan</TabsTrigger>
        </TabsList>
        <TabsContent value="findings" className="mt-4">
          <FindingsList report={report} />
        </TabsContent>
        <TabsContent value="remediation" className="mt-4">
          <RemediationView report={report} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
