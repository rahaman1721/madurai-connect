import type { ComplaintRecord } from '../types/domain.ts';
import { getSupabaseClient } from './supabaseClient.ts';

export function buildPrivacyExportPayload(userId: string, complaints: ComplaintRecord[]): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      platform: 'Madurai Connect (Independent Civic Platform)',
      userId,
      complaintCount: complaints.length,
      complaints,
    },
    null,
    2,
  );
}

export async function submitPrivacyOrAbuseRequest(params: {
  requestType: 'account_deletion' | 'data_export' | 'abuse_report' | 'false_complaint';
  userId?: string;
  complaintId?: string;
  reason: string;
}): Promise<{ queuedRemotely: boolean; recordedAt: string }> {
  const now = new Date().toISOString();
  const client = getSupabaseClient();
  if (client) {
    await client.from('privacy_and_abuse_requests').insert({
      request_type: params.requestType,
      requester_user_id: params.userId ?? null,
      target_complaint_id: params.complaintId ?? null,
      reason: params.reason.slice(0, 500),
    });
    return { queuedRemotely: true, recordedAt: now };
  }
  return { queuedRemotely: false, recordedAt: now };
}
