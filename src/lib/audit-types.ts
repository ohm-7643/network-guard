export type Vendor = "cisco" | "juniper" | "arista";

export const VENDOR_LABELS: Record<Vendor, string> = {
  cisco: "Cisco IOS",
  juniper: "Juniper Junos",
  arista: "Arista EOS",
};

export type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
export type FindingStatus = "PASS" | "FAIL";

export interface Finding {
  rule_id: string;
  rule: string;
  framework: string;
  status: FindingStatus;
  severity: Severity;
  message: string;
  evidence: string;
  recommendation: string;
  cli_remediation: string;
}

export interface AuditReport {
  hostname: string;
  vendor: string;
  timestamp: string;
  complianceScore: number;
  compliant: boolean;
  totalRules: number;
  passed: number;
  failed: number;
  severityCounts: Record<Severity, number>;
  findings: Finding[];
}

const SEVERITIES: Severity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];

function toSeverity(value: unknown): Severity {
  const v = String(value ?? "").toUpperCase();
  return (SEVERITIES as string[]).includes(v) ? (v as Severity) : "LOW";
}

function pick<T>(obj: Record<string, unknown>, keys: string[]): T | undefined {
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null) return obj[k] as T;
  }
  return undefined;
}

function str(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map((v) => str(v)).join("\n");
  return String(value);
}

/** Tolerant normalizer: FastAPI backends vary in field naming. */
export function normalizeReport(raw: unknown): AuditReport {
  const root = (raw ?? {}) as Record<string, unknown>;
  const data = (pick<Record<string, unknown>>(root, ["report", "result", "data"]) ??
    root) as Record<string, unknown>;

  const rawFindings =
    pick<unknown[]>(data, ["findings", "results", "checks", "rules", "issues"]) ?? [];

  const findings: Finding[] = (Array.isArray(rawFindings) ? rawFindings : []).map((f, i) => {
    const item = (f ?? {}) as Record<string, unknown>;
    const statusRaw = String(
      pick<string>(item, ["status", "result", "outcome"]) ??
        (item["passed"] === true ? "PASS" : item["passed"] === false ? "FAIL" : "FAIL"),
    ).toUpperCase();
    const status: FindingStatus =
      statusRaw.startsWith("PASS") || statusRaw === "OK" || statusRaw === "TRUE" ? "PASS" : "FAIL";
    return {
      rule_id: str(pick(item, ["rule_id", "id", "check_id"]) ?? `finding-${i + 1}`),
      rule: str(pick(item, ["rule", "rule_name", "name", "title", "check"]) ?? `Rule ${i + 1}`),
      framework: str(pick(item, ["framework", "benchmark", "standard", "compliance"])),
      status,
      severity: toSeverity(pick(item, ["severity", "risk", "level"])),
      message: str(pick(item, ["message", "description", "detail", "details"])),
      evidence: str(pick(item, ["evidence", "matched", "match", "observed", "config_line"])),
      recommendation: str(pick(item, ["recommendation", "remediation", "fix", "advice"])),
      cli_remediation: str(
        pick(item, ["cli_remediation", "cli", "command", "commands", "cli_fix", "config"]),
      ),
    };
  });

  const passed = findings.filter((f) => f.status === "PASS").length;
  const failed = findings.length - passed;
  const totalRules = Number(pick(data, ["total_rules", "totalRules", "total"]) ?? findings.length);

  const scoreRaw = pick<number>(data, ["compliance_score", "complianceScore", "score"]);
  const complianceScore =
    typeof scoreRaw === "number"
      ? Math.round(scoreRaw <= 1 ? scoreRaw * 100 : scoreRaw)
      : totalRules > 0
        ? Math.round((passed / totalRules) * 100)
        : 0;

  const severityCounts: Record<Severity, number> = {
    CRITICAL: 0,
    HIGH: 0,
    MEDIUM: 0,
    LOW: 0,
  };
  for (const f of findings) if (f.status === "FAIL") severityCounts[f.severity] += 1;

  return {
    hostname: String(
      pick<string>(data, ["hostname", "host_name", "device", "device_name"]) ?? "Unknown device",
    ),
    vendor: String(pick<string>(data, ["vendor", "platform"]) ?? "Cisco"),
    timestamp: String(
      pick<string>(data, ["timestamp", "audited_at", "generated_at", "time"]) ??
        new Date().toISOString(),
    ),
    complianceScore,
    compliant: failed === 0 && findings.length > 0,
    totalRules,
    passed,
    failed,
    severityCounts,
    findings,
  };
}

export interface ScoreTier {
  label: string;
  token: string;
}

export function scoreTier(score: number): ScoreTier {
  if (score >= 100) return { label: "Compliant", token: "pass" };
  if (score >= 80) return { label: "Mostly Compliant", token: "low" };
  if (score >= 50) return { label: "Needs Attention", token: "medium" };
  return { label: "Critical", token: "critical" };
}

export const SEVERITY_ORDER = SEVERITIES;

export type SampleKind = "insecure" | "secure";

export const INSECURE_CISCO_CONFIG = `!
version 15.2
service timestamps debug datetime msec
no service password-encryption
!
hostname BAD-RTR-01
!
enable password cisco123
!
ip domain-name corp.example.com
!
line con 0
 exec-timeout 0 0
line vty 0 4
 transport input telnet
 password cisco
!
ip ssh version 1
!
end
`;

export const SECURE_CISCO_CONFIG = `!
version 15.2
service timestamps debug datetime msec
service password-encryption
!
hostname SEC-RTR-01
!
enable secret 9 $9$Xh2kQ0pLm3RtE1
!
ip domain-name corp.example.com
crypto key generate rsa modulus 2048
ip ssh version 2
!
line con 0
 exec-timeout 5 0
line vty 0 4
 transport input ssh
 exec-timeout 5 0
!
end
`;

/** Backwards-compatible alias. */
export const SAMPLE_CISCO_CONFIG = INSECURE_CISCO_CONFIG;

const CIS = "CIS Cisco IOS 15 Benchmark";
const NIST = "NIST SP 800-53 Rev.5";

export const JUNIPER_SECURE_CONFIG = `system {
    host-name EDGE-RTR-01;
    services {
        ssh;
    }
    syslog {
        host {
            10.0.0.10 {
                any info;
            }
        }
    }
}
`;

export const JUNIPER_INSECURE_CONFIG = `system {
    host-name BAD-EDGE-RTR-01;
    services {
        telnet;
    }
}
`;

export const ARISTA_SECURE_CONFIG = `!
hostname DC1-LEAF-01
service password-encryption
!
no management telnet
management ssh
   idle-timeout 5
!
logging host 10.0.0.20
logging level all informational
!
end
`;

export const ARISTA_INSECURE_CONFIG = `!
hostname BAD-LEAF-01
no service password-encryption
!
management telnet
   no shutdown
management ssh
   idle-timeout 0
!
no logging host
!
end
`;

export function sampleConfig(vendor: Vendor, kind: SampleKind): { name: string; body: string } {
  if (vendor === "juniper") {
    return kind === "secure"
      ? { name: "edge-rtr-01.conf", body: JUNIPER_SECURE_CONFIG }
      : { name: "bad-edge-rtr-01.conf", body: JUNIPER_INSECURE_CONFIG };
  }
  if (vendor === "arista") {
    return kind === "secure"
      ? { name: "dc1-leaf-01.cfg", body: ARISTA_SECURE_CONFIG }
      : { name: "bad-leaf-01.cfg", body: ARISTA_INSECURE_CONFIG };
  }
  return kind === "secure"
    ? { name: "sec-rtr-01_running-config.cfg", body: SECURE_CISCO_CONFIG }
    : { name: "bad-rtr-01_running-config.cfg", body: INSECURE_CISCO_CONFIG };
}

export function buildDemoReport(
  kind: SampleKind = "insecure",
  vendor: Vendor = "cisco",
): AuditReport {
  if (vendor === "juniper") {
    return kind === "secure" ? juniperSecureReport() : juniperInsecureReport();
  }
  if (vendor === "arista") {
    return kind === "secure" ? aristaSecureReport() : aristaInsecureReport();
  }
  return kind === "secure" ? secureReport() : insecureReport();
}

const JCIS = "CIS Juniper Junos Benchmark";
const ACIS = "CIS Arista EOS Benchmark";

function aristaFindings(status: FindingStatus): Finding[] {
  const passing = status === "PASS";
  return [
    {
      rule_id: "CIS-EOS-1.1",
      rule: "Telnet Service Disabled",
      framework: `${ACIS} · NIST SP 800-53 Rev.5 AC-17`,
      status,
      severity: "CRITICAL",
      message: passing
        ? "Telnet is disabled for device management."
        : "Telnet management is enabled, exposing administrative sessions in cleartext.",
      evidence: passing ? "no management telnet" : "management telnet\n   no shutdown",
      recommendation: passing ? "" : "Disable Telnet and permit encrypted SSH management only.",
      cli_remediation: passing
        ? ""
        : "configure terminal\nno management telnet\nmanagement ssh\nend\nwrite memory",
    },
    {
      rule_id: "CIS-EOS-1.2",
      rule: "Management Session Timeout",
      framework: `${ACIS} · NIST SP 800-53 Rev.5 AC-11`,
      status,
      severity: "HIGH",
      message: passing
        ? "SSH management sessions have a five-minute idle timeout."
        : "SSH management sessions do not expire when left idle.",
      evidence: passing ? "management ssh\n   idle-timeout 5" : "management ssh\n   idle-timeout 0",
      recommendation: passing ? "" : "Set a short idle timeout for SSH management sessions.",
      cli_remediation: passing
        ? ""
        : "configure terminal\nmanagement ssh\n   idle-timeout 5\nend\nwrite memory",
    },
    {
      rule_id: "CIS-EOS-2.1",
      rule: "Remote Logging Configured",
      framework: `${ACIS} · NIST SP 800-53 Rev.5 AU-4`,
      status,
      severity: "MEDIUM",
      message: passing
        ? "System events are forwarded to a remote log collector."
        : "No remote logging host is configured, preventing off-device audit retention.",
      evidence: passing ? "logging host 10.0.0.20" : "no logging host",
      recommendation: passing ? "" : "Forward informational events to a centralized logging server.",
      cli_remediation: passing
        ? ""
        : "configure terminal\nlogging host 10.0.0.20\nlogging level all informational\nend\nwrite memory",
    },
    {
      rule_id: "CIS-EOS-1.3",
      rule: "Password Encryption Enabled",
      framework: `${ACIS} · NIST SP 800-53 Rev.5 IA-5`,
      status,
      severity: "HIGH",
      message: passing
        ? "Password encryption is enabled globally."
        : "Password encryption is disabled, allowing credentials to appear in readable form.",
      evidence: passing ? "service password-encryption" : "no service password-encryption",
      recommendation: passing ? "" : "Enable global password encryption and rotate exposed credentials.",
      cli_remediation: passing
        ? ""
        : "configure terminal\nservice password-encryption\nend\nwrite memory",
    },
  ];
}

function aristaInsecureReport(): AuditReport {
  const findings = aristaFindings("FAIL");
  return normalizeReport({
    hostname: "BAD-LEAF-01",
    vendor: "Arista EOS",
    timestamp: new Date().toISOString(),
    total_rules: findings.length,
    findings,
  });
}

function aristaSecureReport(): AuditReport {
  const findings = aristaFindings("PASS");
  return normalizeReport({
    hostname: "DC1-LEAF-01",
    vendor: "Arista EOS",
    timestamp: new Date().toISOString(),
    total_rules: findings.length,
    findings,
  });
}

function juniperInsecureReport(): AuditReport {
  const findings: Finding[] = [
    {
      rule_id: "CIS-JUN-1.1",
      rule: "Telnet Service Disabled",
      framework: `${JCIS} · NIST SP 800-53 Rev.5 AC-17`,
      status: "FAIL",
      severity: "CRITICAL",
      message: "The telnet service is enabled, exposing management credentials in cleartext.",
      evidence: "system { services { telnet; } }",
      recommendation: "Delete the telnet service and use SSH for all management access.",
      cli_remediation: "configure\ndelete system services telnet\nset system services ssh\ncommit and-quit",
    },
    {
      rule_id: "CIS-JUN-1.2",
      rule: "SSH Service Enabled",
      framework: JCIS,
      status: "FAIL",
      severity: "HIGH",
      message: "No SSH service is configured, so there is no encrypted management path.",
      evidence: "system { services { telnet; } }",
      recommendation: "Enable SSH and restrict it to protocol version 2.",
      cli_remediation: "configure\nset system services ssh protocol-version v2\ncommit and-quit",
    },
    {
      rule_id: "CIS-JUN-3.1",
      rule: "Remote Syslog Configured",
      framework: `${JCIS} · NIST SP 800-53 Rev.5 AU-4`,
      status: "FAIL",
      severity: "MEDIUM",
      message: "No remote syslog host is defined, so audit records are not retained off-box.",
      evidence: "no syslog host stanza found",
      recommendation: "Forward logs to a central syslog collector.",
      cli_remediation: "configure\nset system syslog host 10.0.0.10 any info\ncommit and-quit",
    },
    {
      rule_id: "CIS-JUN-1.5",
      rule: "Hostname Configured",
      framework: JCIS,
      status: "PASS",
      severity: "LOW",
      message: "Device hostname 'BAD-EDGE-RTR-01' is configured.",
      evidence: "host-name BAD-EDGE-RTR-01;",
      recommendation: "",
      cli_remediation: "",
    },
  ];

  return normalizeReport({
    hostname: "BAD-EDGE-RTR-01",
    vendor: "Juniper Junos",
    timestamp: new Date().toISOString(),
    total_rules: findings.length,
    findings,
  });
}

function juniperSecureReport(): AuditReport {
  const findings: Finding[] = [
    {
      rule_id: "CIS-JUN-1.1",
      rule: "Telnet Service Disabled",
      framework: `${JCIS} · NIST SP 800-53 Rev.5 AC-17`,
      status: "PASS",
      severity: "CRITICAL",
      message: "Telnet is not enabled on the device.",
      evidence: "no telnet stanza under system services",
      recommendation: "",
      cli_remediation: "",
    },
    {
      rule_id: "CIS-JUN-1.2",
      rule: "SSH Service Enabled",
      framework: JCIS,
      status: "PASS",
      severity: "HIGH",
      message: "SSH is configured for encrypted management access.",
      evidence: "system { services { ssh; } }",
      recommendation: "",
      cli_remediation: "",
    },
    {
      rule_id: "CIS-JUN-3.1",
      rule: "Remote Syslog Configured",
      framework: `${JCIS} · NIST SP 800-53 Rev.5 AU-4`,
      status: "PASS",
      severity: "MEDIUM",
      message: "Logs are forwarded to remote collector 10.0.0.10.",
      evidence: "syslog { host { 10.0.0.10 { any info; } } }",
      recommendation: "",
      cli_remediation: "",
    },
    {
      rule_id: "CIS-JUN-1.5",
      rule: "Hostname Configured",
      framework: JCIS,
      status: "PASS",
      severity: "LOW",
      message: "Device hostname 'EDGE-RTR-01' is configured.",
      evidence: "host-name EDGE-RTR-01;",
      recommendation: "",
      cli_remediation: "",
    },
  ];

  return normalizeReport({
    hostname: "EDGE-RTR-01",
    vendor: "Juniper Junos",
    timestamp: new Date().toISOString(),
    total_rules: findings.length,
    findings,
  });
}

function insecureReport(): AuditReport {
  const findings: Finding[] = [
    {
      rule_id: "CIS-1.1.1",
      rule: "Enable Secret Password",
      framework: `${CIS} · ${NIST} IA-5`,
      status: "FAIL",
      severity: "CRITICAL",
      message:
        "Privileged EXEC access is protected by a reversible 'enable password' instead of a hashed 'enable secret'.",
      evidence: "enable password cisco123",
      recommendation:
        "Remove the cleartext enable password and configure a type-9 (scrypt) enable secret.",
      cli_remediation: "configure terminal\n no enable password\n enable secret 9 <strong-secret>\n end\nwrite memory",
    },
    {
      rule_id: "CIS-1.2.4",
      rule: "Telnet Disabled on VTY Lines",
      framework: `${CIS} · ${NIST} AC-17`,
      status: "FAIL",
      severity: "CRITICAL",
      message:
        "VTY lines 0-4 accept Telnet, so management sessions and credentials traverse the network unencrypted.",
      evidence: "line vty 0 4\n transport input telnet",
      recommendation: "Restrict VTY transport to SSH only and remove the shared line password.",
      cli_remediation:
        "configure terminal\n line vty 0 4\n  transport input ssh\n  login local\n  exec-timeout 5 0\n end\nwrite memory",
    },
    {
      rule_id: "CIS-1.5.1",
      rule: "SSH Version 2 Enforced",
      framework: `${CIS} · ${NIST} SC-8`,
      status: "FAIL",
      severity: "HIGH",
      message:
        "The device negotiates SSH version 1, which has known cryptographic weaknesses and is deprecated.",
      evidence: "ip ssh version 1",
      recommendation:
        "Generate a 2048-bit RSA key pair and force SSH version 2 for all management access.",
      cli_remediation:
        "configure terminal\n ip domain-name corp.example.com\n crypto key generate rsa modulus 2048\n ip ssh version 2\n ip ssh time-out 60\n end\nwrite memory",
    },
    {
      rule_id: "CIS-1.1.4",
      rule: "Service Password Encryption",
      framework: `${CIS} · ${NIST} IA-5(1)`,
      status: "FAIL",
      severity: "HIGH",
      message:
        "Password encryption service is disabled, leaving line and username passwords stored in plaintext in the config.",
      evidence: "no service password-encryption",
      recommendation: "Enable the global password-encryption service and re-enter existing passwords.",
      cli_remediation: "configure terminal\n service password-encryption\n end\nwrite memory",
    },
    {
      rule_id: "CIS-1.3.1",
      rule: "Hostname Configured",
      framework: CIS,
      status: "PASS",
      severity: "LOW",
      message: "Device hostname 'BAD-RTR-01' is configured and follows the naming standard.",
      evidence: "hostname BAD-RTR-01",
      recommendation: "",
      cli_remediation: "",
    },
    {
      rule_id: "CIS-1.3.2",
      rule: "IP Domain Name Configured",
      framework: CIS,
      status: "PASS",
      severity: "LOW",
      message: "ip domain-name is present, which is required for RSA key generation.",
      evidence: "ip domain-name corp.example.com",
      recommendation: "",
      cli_remediation: "",
    },
    {
      rule_id: "CIS-5.1.4",
      rule: "Service Timestamps Enabled",
      framework: `${CIS} · ${NIST} AU-8`,
      status: "PASS",
      severity: "MEDIUM",
      message: "Debug and log timestamps with millisecond precision are enabled.",
      evidence: "service timestamps debug datetime msec",
      recommendation: "",
      cli_remediation: "",
    },
  ];

  return normalizeReport({
    hostname: "BAD-RTR-01",
    vendor: "Cisco IOS 15.2",
    timestamp: new Date().toISOString(),
    total_rules: findings.length,
    findings,
  });
}

function secureReport(): AuditReport {
  const findings: Finding[] = [
    {
      rule_id: "CIS-1.1.1",
      rule: "Enable Secret Password",
      framework: `${CIS} · ${NIST} IA-5`,
      status: "PASS",
      severity: "CRITICAL",
      message: "Privileged EXEC access is protected by a hashed enable secret.",
      evidence: "enable secret 9 $9$Xh2kQ0pLm3RtE1",
      recommendation: "",
      cli_remediation: "",
    },
    {
      rule_id: "CIS-1.2.4",
      rule: "Telnet Disabled on VTY Lines",
      framework: `${CIS} · ${NIST} AC-17`,
      status: "PASS",
      severity: "CRITICAL",
      message: "VTY lines accept SSH only; Telnet is disabled.",
      evidence: "line vty 0 4\n transport input ssh",
      recommendation: "",
      cli_remediation: "",
    },
    {
      rule_id: "CIS-1.5.1",
      rule: "SSH Version 2 Enforced",
      framework: `${CIS} · ${NIST} SC-8`,
      status: "PASS",
      severity: "HIGH",
      message: "SSH version 2 is enforced with a 2048-bit RSA key pair.",
      evidence: "ip ssh version 2",
      recommendation: "",
      cli_remediation: "",
    },
    {
      rule_id: "CIS-1.1.4",
      rule: "Service Password Encryption",
      framework: `${CIS} · ${NIST} IA-5(1)`,
      status: "PASS",
      severity: "HIGH",
      message: "Password encryption service is enabled globally.",
      evidence: "service password-encryption",
      recommendation: "",
      cli_remediation: "",
    },
    {
      rule_id: "CIS-1.5.2",
      rule: "Exec Timeout on Management Lines",
      framework: `${CIS} · ${NIST} AC-11`,
      status: "PASS",
      severity: "MEDIUM",
      message: "Console and VTY lines idle out after 5 minutes.",
      evidence: "exec-timeout 5 0",
      recommendation: "",
      cli_remediation: "",
    },
    {
      rule_id: "CIS-1.3.1",
      rule: "Hostname Configured",
      framework: CIS,
      status: "PASS",
      severity: "LOW",
      message: "Device hostname 'SEC-RTR-01' is configured.",
      evidence: "hostname SEC-RTR-01",
      recommendation: "",
      cli_remediation: "",
    },
    {
      rule_id: "CIS-5.1.4",
      rule: "Service Timestamps Enabled",
      framework: `${CIS} · ${NIST} AU-8`,
      status: "PASS",
      severity: "MEDIUM",
      message: "Debug and log timestamps with millisecond precision are enabled.",
      evidence: "service timestamps debug datetime msec",
      recommendation: "",
      cli_remediation: "",
    },
  ];

  return normalizeReport({
    hostname: "SEC-RTR-01",
    vendor: "Cisco IOS 15.2",
    timestamp: new Date().toISOString(),
    total_rules: findings.length,
    findings,
  });
}
