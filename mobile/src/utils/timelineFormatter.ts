import type { CivicStatusEvent, VerificationSource } from '../types/domain.ts';

const SOURCE_LABELS: Record<VerificationSource, string> = {
  system_local: 'Saved Locally',
  user_reported: 'Citizen Confirmed',
  admin_verified: 'Admin Verified',
  authorized_api: 'Official API Synced',
};

export interface FormattedTimelineStep {
  id: string;
  status: string;
  sourceLabel: string;
  note: string;
  createdAt: string;
}

export function formatChronologicalTimeline(events: CivicStatusEvent[]): FormattedTimelineStep[] {
  return [...events]
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
    .map((ev) => ({
      id: ev.id,
      status: ev.status,
      sourceLabel: SOURCE_LABELS[ev.verificationSource] ?? ev.verificationSource,
      note: ev.note,
      createdAt: ev.createdAt,
    }));
}
