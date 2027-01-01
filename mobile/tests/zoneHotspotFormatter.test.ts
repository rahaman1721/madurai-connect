import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatZoneHotspots } from '../src/utils/zoneHotspotFormatter.ts';
import type { ComplaintRecord } from '../src/types/domain.ts';

function sampleRec(id: string, wardNumber: number, status: ComplaintRecord['status']): ComplaintRecord {
  return {
    id,
    trackingCode: `MC-${id}`,
    userId: 'u1',
    categoryId: 'roads',
    subcategoryId: 'pothole',
    routedDepartmentId: 'madurai_corp',
    escalationDepartmentId: null,
    title: 'Sample civic issue',
    description: 'Road repair required',
    language: 'en',
    severity: 'high',
    localityId: 'anna_nagar',
    localityName: 'Anna Nagar',
    landmark: 'Signal',
    wardNumber,
    exactLatitude: 9.92,
    exactLongitude: 78.15,
    publicLatitude: 9.921,
    publicLongitude: 78.15,
    photoUris: [],
    status,
    verificationSource: 'user_reported',
    isPublicMapVisible: true,
    isSample: false,
    createdAt: '2027-01-01T00:00:00.000Z',
    updatedAt: '2027-01-01T00:00:00.000Z',
    officialReferences: [],
    timeline: [],
  };
}

describe('formatZoneHotspots', () => {
  it('assigns ELEVATED severity when >= 2 open issues exist in a zone and computes resolution %', () => {
    const hotspots = formatZoneHotspots([
      sampleRec('1', 42, 'submitted_user_confirmed'),
      sampleRec('2', 43, 'submitted_user_confirmed'),
      sampleRec('3', 44, 'resolved_verified'),
      sampleRec('4', 45, 'resolved_verified'),
    ]);
    assert.equal(hotspots.length, 1);
    assert.equal(hotspots[0]?.severity, 'ELEVATED');
    assert.equal(hotspots[0]?.resolutionRatePct, 50);
    assert.match(hotspots[0]?.headlineEn ?? '', /Zone 3/);
    assert.match(hotspots[0]?.headlineTa ?? '', /மண்டலம் 3/);
  });
});
