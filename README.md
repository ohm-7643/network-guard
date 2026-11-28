# Network Guard
AU736K
Create an enterprise frontend prototype for SIH26155: 'AI-Driven Multi-Vendor Network Security Compliance Auditor'.

Key requirements:
1. Pure frontend-only application connecting to an external FastAPI endpoint (default: http://127.0.0.1:8000/audit/cisco, configurable via environment variable VITE_API_URL or a quick settings/connection config modal).
2. Uses multipart/form-data with field 'file' using FormData without setting manual Content-Type header.
3. Realistic enterprise cybersecurity UI:
   - Dark theme, clean typography, crisp borders, subtle status indicators (no gaming neon/excessive animations).
   - Header with 'SIH26155', 'Network Security Compliance Auditor', multi-vendor badge (Cisco active, Juniper/Arista coming soon badge), API connection status pill, and 'New Audit' button.
   - Upload section: drag-and-drop zone accepting .cfg and .txt, file details (name, size), clear file action, and 'Run Security Audit' button (disabled until valid file is selected).
   - Include a 'Load Sample Cisco Config' or 'Demo Mode' toggle so judges/users can test the UI even when the local FastAPI server isn't currently running.
   - Scanning state with animated progress steps: 'Reading configuration', 'Parsing network settings', 'Checking security rules against CIS benchmarks', 'Generating compliance report'.
   - Results view:
     * Device header: Hostname, Vendor (Cisco), Audit timestamp, Compliance status badge (Compliant / Non-Compliant).
     * Visual Compliance Score component with tier coloring (0-49% Critical, 50-79% Needs Attention, 80-99% Mostly Compliant, 100% Compliant).
     * Executive metric cards: Total rules, Passed rules, Failed rules, Critical/High/Medium/Low breakdown.
     * Filterable Findings list (all, failed, passed, filter by severity: CRITICAL, HIGH, MEDIUM, LOW) with rich cards showing Rule name, Status (PASS/FAIL), Severity tag, Message, and expandable/highlighted Recommendation.
     * Remediation & Action Plan tab/section summarizing all actionable fixes and Cisco CLI syntax recommendations.
     * Export / Print report button (JSON & printable view).
   - Robust error handling: empty file, invalid extension, backend unreachable (connection refused with instructions on running the FastAPI backend), HTTP 400/500 errors.
   - Component architecture: Header, FileDropzone, AuditProgress, ComplianceScore, SummaryCards, FindingsList, FindingCard, RemediationView, ErrorAlert, ApiSettingsModal.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/56b277d6-ad71-420f-88cd-1b3a7f8fa7d0).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
