import type { ComplaintRecord, LanguageCode } from '../types/domain.ts';

export function buildComplaintCardAccessibilityLabel(
  issue: Pick<ComplaintRecord, 'trackingCode' | 'title' | 'localityName' | 'severity' | 'status'>,
  language: LanguageCode,
): string {
  if (language === 'ta') {
    return `புகார் ${issue.trackingCode}, ${issue.localityName}: ${issue.title}. தீவிரம் ${issue.severity}, நிலை ${issue.status}.`;
  }
  return `Complaint ${issue.trackingCode} in ${issue.localityName}: ${issue.title}. Severity ${issue.severity}, status ${issue.status}.`;
}
