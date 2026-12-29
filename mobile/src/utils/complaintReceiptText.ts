import type { ComplaintRecord } from '../types/domain.ts';

export function formatComplaintShareSummary(issue: ComplaintRecord, departmentLabel: string): string {
  const sampleNote = issue.isSample ? ' [SAMPLE DEMO RECORD]' : '';
  const refIds =
    issue.officialReferences.length > 0
      ? issue.officialReferences.map((r) => `#${r.referenceNumber}`).join(', ')
      : 'Pending citizen submission to official channel';

  const lines = [
    `Madurai Connect Civic Report${sampleNote}`,
    `Tracking ID: ${issue.trackingCode}`,
    `Issue: ${issue.title}`,
    `Locality & Landmark: ${issue.localityName} — ${issue.landmark || 'Landmark not provided'}`,
    `Severity: ${issue.severity.toUpperCase()}`,
    `Routed Authority: ${departmentLabel}`,
    `Official Ref: ${refIds}`,
  ];
  return lines.join('\n');
}
