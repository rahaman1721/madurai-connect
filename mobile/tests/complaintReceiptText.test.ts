import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatComplaintShareSummary } from '../src/utils/complaintReceiptText.ts';
import type { ComplaintRecord } from '../src/types/domain.ts';

describe('Civic Complaint Grievance Share Summary', () => {
  it('formats tracking ID, landmark, severity, and official references clearly', () => {
    const rec: ComplaintRecord = {
      id: 'r1',
      trackingCode: 'MC-2026-888',
      userId: 'u1',
      categoryId: 'roads',
      subcategoryId: 'pothole',
      routedDepartmentId: 'madurai_corp',
      escalationDepartmentId: null,
      title: 'Deep road crater near Kalavasal signal',
      description: 'Dangerous two-wheeler crater beside metro pillar work',
      language: 'en',
      severity: 'high',
      localityId: 'kalavasal',
      localityName: 'Kalavasal',
      landmark: 'Kalavasal Bypass Junction',
      wardNumber: 83,
      exactLatitude: 9.927,
      exactLongitude: 78.095,
      publicLatitude: 9.927,
      publicLongitude: 78.096,
      photoUris: [],
      status: 'submitted_user_confirmed',
      verificationSource: 'user_reported',
      isPublicMapVisible: true,
      isSample: false,
      createdAt: '2026-12-28T00:00:00.000Z',
      updatedAt: '2026-12-28T00:00:00.000Z',
      officialReferences: [
        {
          id: 'ref1',
          departmentId: 'madurai_corp',
          referenceNumber: 'MCMC-4421',
          submissionChannel: 'official_handoff_portal_link',
          submittedAt: '2026-12-28T01:00:00.000Z',
          receiptNote: null,
          verificationSource: 'user_reported',
        },
      ],
      timeline: [],
    };

    const summary = formatComplaintShareSummary(rec, 'Madurai City Municipal Corporation');
    assert.match(summary, /MC-2026-888/);
    assert.match(summary, /Kalavasal Bypass Junction/);
    assert.match(summary, /#MCMC-4421/);
  });
});
