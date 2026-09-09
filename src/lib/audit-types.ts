export type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
export type FindingStatus = "PASS" | "FAIL";

export interface Finding {
  id: string;
  rule: string;
  status: FindingStatus;
  severity: Severity;
  message: string;
  recommendation?: string | undefined;
  cli?: string | undefined;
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
      id: String(pick<string>(item, ["id", "rule_id", "check_id"]) ?? `finding-${i + 1}`),
      rule: String(
        pick<string>(item, ["rule", "rule_name", "name", "title", "check"]) ?? `Rule ${i + 1}`,
      ),
      status,
      severity: toSeverity(pick(item, ["severity", "risk", "level"])),
      message: String(pick<string>(item, ["message", "description", "detail", "details"]) ?? ""),
      recommendation: pick<string>(item, ["recommendation", "remediation", "fix", "advice"]),
      cli: pick<string>(item, ["cli", "command", "commands", "cli_fix", "config"]),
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
    hostname: String(pick<string>(data, ["hostname", "host_name", "device", "device_name"]) ?? "Unknown device"),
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

export const SAMPLE_CISCO_CONFIG = `!
version 15.2
service timestamps debug datetime msec
no service password-encryption
!
hostname EDGE-RTR-01
!
enable password cisco123
!
no aaa new-model
!
ip domain-name corp.example.com
!
username admin privilege 15 password 0 admin
!
interface GigabitEthernet0/0
 description WAN uplink
 ip address 203.0.113.2 255.255.255.0
 no ip access-group WAN-IN in
!
line con 0
 exec-timeout 0 0
 no login
line vty 0 4
 transport input telnet
 exec-timeout 0 0
 password cisco
!
snmp-server community public RO
!
no logging buffered
no ntp server 10.0.0.1
!
end
`;

export function buildDemoReport(): AuditReport {
  const findings: Finding[] = [
    {
      id: "CIS-1.1.1",
      rule: "Enable secret configured instead of enable password",
      status: "FAIL",
      severity: "CRITICAL",
      message: "Device uses 'enable password' in cleartext. Privileged mode credentials are recoverable.",
      recommendation: "Replace the enable password with an MD5/SHA hashed enable secret.",
      cli: "no enable password\nenable secret 9 <strong-secret>",
    },
    {
      id: "CIS-1.2.4",
      rule: "Telnet disabled on VTY lines",
      status: "FAIL",
      severity: "CRITICAL",
      message: "VTY lines 0-4 accept 'transport input telnet'; management traffic is unencrypted.",
      recommendation: "Restrict VTY transport to SSH only and generate RSA keys of at least 2048 bits.",
      cli: "line vty 0 4\n transport input ssh\ncrypto key generate rsa modulus 2048\nip ssh version 2",
    },
    {
      id: "CIS-1.1.4",
      rule: "Password encryption service enabled",
      status: "FAIL",
      severity: "HIGH",
      message: "'no service password-encryption' leaves line and username passwords in plaintext.",
      recommendation: "Enable the password encryption service globally.",
      cli: "service password-encryption",
    },
    {
      id: "CIS-2.1.1",
      rule: "AAA new-model enabled",
      status: "FAIL",
      severity: "HIGH",
      message: "AAA is disabled, so authentication, authorization and accounting are not centrally enforced.",
      recommendation: "Enable AAA and bind login authentication to a TACACS+/RADIUS group with local fallback.",
      cli: "aaa new-model\naaa authentication login default group tacacs+ local\naaa authorization exec default group tacacs+ local",
    },
    {
      id: "CIS-3.2.1",
      rule: "SNMP community strings are not default",
      status: "FAIL",
      severity: "HIGH",
      message: "Default read-only community string 'public' detected on snmp-server.",
      recommendation: "Remove default communities and migrate to SNMPv3 with authPriv.",
      cli: "no snmp-server community public RO\nsnmp-server group SECURE v3 priv\nsnmp-server user noc SECURE v3 auth sha <auth> priv aes 128 <priv>",
    },
    {
      id: "CIS-1.5.2",
      rule: "VTY and console exec-timeout configured",
      status: "FAIL",
      severity: "MEDIUM",
      message: "'exec-timeout 0 0' disables idle session timeout on console and VTY lines.",
      recommendation: "Set an idle timeout of 10 minutes or less on all management lines.",
      cli: "line con 0\n exec-timeout 9 59\nline vty 0 4\n exec-timeout 9 59",
    },
    {
      id: "CIS-4.1.1",
      rule: "Inbound ACL applied to WAN interface",
      status: "FAIL",
      severity: "MEDIUM",
      message: "GigabitEthernet0/0 (WAN uplink) has no inbound access-group applied.",
      recommendation: "Apply a deny-by-default inbound ACL on all untrusted interfaces.",
      cli: "interface GigabitEthernet0/0\n ip access-group WAN-IN in",
    },
    {
      id: "CIS-5.1.1",
      rule: "Logging buffered enabled",
      status: "FAIL",
      severity: "MEDIUM",
      message: "Local buffered logging is disabled; incident forensics data is not retained.",
      recommendation: "Enable buffered logging at informational level and forward to a syslog collector.",
      cli: "logging buffered 64000 informational\nlogging host 10.10.10.20",
    },
    {
      id: "CIS-5.2.3",
      rule: "NTP time source configured",
      status: "FAIL",
      severity: "LOW",
      message: "No NTP server configured; log timestamps cannot be correlated reliably.",
      recommendation: "Configure at least two authenticated NTP servers.",
      cli: "ntp server 10.0.0.1\nntp server 10.0.0.2",
    },
    {
      id: "CIS-1.3.1",
      rule: "Hostname configured",
      status: "PASS",
      severity: "LOW",
      message: "Device hostname 'EDGE-RTR-01' is set and follows the naming standard.",
    },
    {
      id: "CIS-1.3.2",
      rule: "IP domain-name configured",
      status: "PASS",
      severity: "LOW",
      message: "ip domain-name corp.example.com is present, required for RSA key generation.",
    },
    {
      id: "CIS-5.1.4",
      rule: "Service timestamps enabled for debug and log",
      status: "PASS",
      severity: "MEDIUM",
      message: "service timestamps debug datetime msec is configured.",
    },
    {
      id: "CIS-2.3.1",
      rule: "Interface descriptions present on uplinks",
      status: "PASS",
      severity: "LOW",
      message: "WAN uplink interface carries a description for change management traceability.",
    },
    {
      id: "CIS-1.4.2",
      rule: "Privileged local account present",
      status: "PASS",
      severity: "LOW",
      message: "A local privilege 15 account exists for break-glass access.",
    },
  ];

  return normalizeReport({
    hostname: "EDGE-RTR-01",
    vendor: "Cisco IOS 15.2",
    timestamp: new Date().toISOString(),
    total_rules: findings.length,
    findings,
  });
}
