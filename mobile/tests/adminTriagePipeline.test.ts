import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatZoneHotspots } from '../src/utils/zoneHotspotFormatter.ts';
import { sortComplaintsForAdminTriage } from '../src/utils/escalationQueue.ts';
import { sanitizeCitizenResolutionNote } from '../src/utils/citizenResolutionNote.ts';
import type { ComplaintRecord } from '../src/types/domain.ts';

function issue(
  id: string,
  wardNumber: number,
  severity: ComplaintRecord['severity'],
  status: ComplaintRecord['status'],
): ComplaintRecord {
  return {
    id,
    trackingCode: `MC-${id}`,
    userId: 'u-civ',
    categoryId: 'electricity',
    subcategoryId: 'exposed_wire',
    routedDepartmentId: 'tnpdcl',
    escalationDepartmentId: null,
    title: 'Exposed live cable near school',
    description: 'Urgent safety hazard',
    language: 'en',
    severity,
    localityId: 'simmakkal',
    localityName: 'Simmakkal',
    landmark: 'Main Bazaar',
    wardNumber,
    exactLatitude: 9.925,
    exactLongitude: 78.12,
    publicLatitude: 9.926,
    publicLongitude: 78.12,
    photoUris: [],
    status,
    verificationSource: 'user_reported',
    isPublicMapVisible: true,
    isSample: false,
    createdAt: '2026-12-29T00:00:00.000Z',
    updatedAt: '2027-01-01T00:00:00.000Z',
    officialReferences: [],
    timeline: [],
  };
}

describe('Admin Triage, Zone Hotspot & Closure Hygiene Pipeline', () => {
  it('ranks critical zone hotspots and enforces PII-safe closure notes', () => {
    const complaints = [
      issue('a', 42, 'low', 'submitted_user_confirmed'),
      issue('b', 43, 'emergency', 'submitted_user_confirmed'),
    ];
    const hotspots = formatZoneHotspots(complaints);
    const prioritized = sortComplaintsForAdminTriage(complaints);
    const closure = sanitizeCitizenResolutionNote('TNPDCL crew replaced cable; verified with +91 9842101234');

    assert.equal(hotspots[0]?.severity, 'ELEVATED');
    assert.equal(prioritized[0]?.complaint.id, 'b');
    assert.equal(closure.valid, true);
    assert.ok(!closure.sanitizedNote.includes('9842101234'));
  });
});
