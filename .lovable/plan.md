# NetSure product redesign

## Outcome
Transform the existing single-screen auditor into a polished, dark enterprise cybersecurity product named **NetSure**, while preserving the current upload, demo, connection, audit parsing, findings, remediation, JSON export, and print behavior.

## Application structure
- Add a persistent responsive shell with a compact left navigation and top command bar.
- Create distinct pages for Dashboard, New Audit, Audit History, Compliance, AI Assistant, Reports, and Settings.
- Keep active audit state in a shared provider so vendor, selected file, progress, errors, and results survive navigation between the workflow pages.
- Use reusable status, metric, empty-state, vendor, and results components rather than duplicating screens.

## Visual system
- Follow the selected **Cybersecurity operations dashboard** direction: layered charcoal surfaces, crisp 1px borders, compact information density, cyan/teal primary actions, restrained severity colors, and subtle grid details.
- Rebrand all visible product copy to NetSure / Network Security Compliance Auditor and remove visible SIH26155 references.
- Keep motion operational and restrained: progress sweeps, state transitions, and chart drawing with reduced-motion support.
- Preserve semantic color tokens and the existing component library; avoid new dependencies.

## Product pages
- **Dashboard:** overall score from the current report when available, audit/check counts, severity metrics, vendor coverage, compliance snapshot, recent-audit empty/current state, and Start New Audit.
- **New Audit:** five-step workflow for vendor selection, upload, analysis, findings review, and export. Support Cisco IOS, Juniper Junos, Arista EOS, and Fortinet with vendor-specific validation and the existing multipart upload behavior.
- **Audit History:** show the current session audit when available; otherwise provide an honest empty state because persistence is not available.
- **Compliance:** derive categories, passed/failed controls, severity distribution, and vendor details only from the active report.
- **AI Assistant:** focused unknown-line interpretation UI using `/ai/interpret`, then human confirmation or correction through `/ai/learn`; no chatbot framing and no fabricated answers.
- **Reports:** expose the active audit’s downloadable PDF through `/audit/{vendor}/pdf`; show an informative empty state without persisted reports.
- **Settings:** connection status, connection editor, demo mode, product information, and supported vendors.

## API preservation
- Keep `POST /audit/{vendor}` as multipart `FormData` with field `file` and no manually set `Content-Type`.
- Add Fortinet to the existing vendor map and endpoint construction without changing Cisco, Juniper, or Arista behavior.
- Add focused client helpers for the existing `/ai/interpret`, `/ai/learn`, and `/audit/{vendor}/pdf` endpoints with surfaced backend errors and disabled in-flight actions.
- Preserve tolerant response normalization and never silently substitute demo data for a real request.

## Verification
- Check every route has unique NetSure metadata.
- Verify desktop and mobile layouts, navigation, empty states, demo Cisco audit, findings expansion, remediation, and export controls in the preview.
- Confirm API endpoint construction, multipart behavior, TypeScript validity, and the latest preview build status.
