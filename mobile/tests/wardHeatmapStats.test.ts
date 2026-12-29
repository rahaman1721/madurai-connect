import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildZoneHeatmapSummary } from '../src/utils/wardHeatmapStats.ts';
import type { ComplaintRecord } from '../src/types/domain.ts';

function rec(id: string, wardNumber: number, isSample: boolean, status: ComplaintRecord['status']): ComplaintRecord {
  return {
    id,
    trackingCode: `MC-${id}`,
    userId: 'u1',
    categoryId: 'roads',
    subcategoryId: 'pothole',
    routedDepartmentId: 'madurai_corp',
    escalationDepartmentId: null,
    title: 'Road repair issue',
    description: 'Pothole blocking traffic',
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
    isSample,
    createdAt: '2026-12-28T00:00:00.000Z',
    updatedAt: '2026-12-28T00:00:00.000Z',
    officialReferences: [],
    timeline: [],
  };
}

describe('Madurai Zone Heatmap Aggregator', () => {
  it('excludes sample rows by default and groups live ward reports into 5 Corporation Zones', () => {
    const summary = buildZoneHeatmapSummary([
      rec('1', 12, true, 'submitted_user_confirmed'),
      rec('2', 42, false, 'submitted_user_confirmed'),
      rec('3', 45, false, 'resolved_verified'),
    ]);

    assert.equal(summary.length, 1);
    assert.equal(summary[0]?.zoneNumber, 3);
    assert.equal(summary[0]?.totalIssues, 2);
    assert.equal(summary[0]?.openIssues, 1);
    assert.equal(summary[0]?.resolvedIssues, 1);
  });
});
