import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sortComplaintsForAdminTriage } from '../src/utils/escalationQueue.ts';
import type { ComplaintRecord } from '../src/types/domain.ts';

function mockIssue(overrides: Partial<ComplaintRecord>): ComplaintRecord {
  return {
    id: 'c1',
    trackingCode: 'MC-1',
    userId: 'u1',
    categoryId: 'roads',
    subcategoryId: 'pothole',
    routedDepartmentId: 'madurai_corp',
    escalationDepartmentId: null,
    title: 'Sample',
    description: 'Description text long enough for check.',
    language: 'en',
    severity: 'medium',
    localityId: 'anna_nagar',
    localityName: 'Anna Nagar',
    landmark: 'Main Road',
    wardNumber: 12,
    exactLatitude: 9.92,
    exactLongitude: 78.15,
    publicLatitude: 9.921,
    publicLongitude: 78.15,
    photoUris: [],
    status: 'submitted_user_confirmed',
    verificationSource: 'user_reported',
    isPublicMapVisible: true,
    isSample: false,
    createdAt: '2026-12-28T00:00:00.000Z',
    updatedAt: '2026-12-28T00:00:00.000Z',
    officialReferences: [],
    timeline: [],
    ...overrides,
  };
}

describe('Admin Escalation Triage Scorer', () => {
  it('ranks overdue emergency live reports above low-priority and resolved items', () => {
    const low = mockIssue({ id: 'low', severity: 'low' });
    const resolved = mockIssue({ id: 'res', severity: 'emergency', status: 'resolved_verified' });
    const urgent = mockIssue({ id: 'emg', severity: 'emergency', photoUris: ['file://p1.jpg'] });

    const sorted = sortComplaintsForAdminTriage([low, resolved, urgent], Date.parse('2026-12-28T10:00:00.000Z'));
    assert.equal(sorted[0]?.complaint.id, 'emg');
    assert.equal(sorted[0]?.isOverdue, true);
    assert.equal(sorted[2]?.complaint.id, 'res');
    assert.equal(sorted[2]?.triageScore, 0);
  });
});
