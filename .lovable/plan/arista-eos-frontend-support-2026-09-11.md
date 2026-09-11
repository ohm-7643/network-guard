# Arista EOS Frontend Support

## Scope
Add Arista EOS as the third fully active vendor while preserving the existing Cisco and Juniper audit flows.

## Implementation
- Expand the shared vendor model and labels to include `arista`.
- Add Arista `.cfg` and `.txt` validation, dynamic upload copy, and an Arista selector option.
- Route real Arista audits through `/audit/arista` using the existing multipart `FormData` upload without setting `Content-Type`.
- Add insecure and secure Arista sample configurations plus corresponding demo reports with EOS-specific findings and CLI remediation.
- Update the header so Cisco IOS, Juniper Junos, and Arista EOS all show active status.
- Update connection settings to list `/`, `/audit/cisco`, `/audit/juniper`, and `/audit/arista`.
- Make finding and remediation labels vendor-neutral or vendor-aware so Arista reports do not display Cisco-specific wording.
- Preserve the existing response normalizer and dashboard behavior for all three vendors.

## Validation
- Check for all stale “Arista coming soon” text.
- Run the project’s TypeScript checks.
- Exercise insecure and secure Arista demo audits in the browser, including findings and remediation views.
