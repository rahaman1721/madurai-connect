import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { findGeoDuplicateMatches } from '../src/utils/geoDuplicateScorer.ts';
import type { ComplaintRecord } from '../src/types/domain.ts';

function sampleIssue(overrides: Partial<ComplaintRecord>): ComplaintRecord {
  return {
    id: 'g1',
    trackingCode: 'MC-G1',
    userId: 'u1',
    categoryId: 'water',
    subcategoryId: 'pipe_leak',
    routedDepartmentId: 'twad_board',
    escalationDepartmentId: null,
    title: 'Main water pipe leakage near Goripalayam bridge',
    description: 'Clean drinking water overflowing onto road junction since morning',
    language: 'en',
    severity: 'high',
    localityId: 'goripalayam',
    localityName: 'Goripalayam',
    landmark: 'Goripalayam Signal',
    wardNumber: 28,
    exactLatitude: 9.9295,
    exactLongitude: 78.1285,
    publicLatitude: 9.93,
    publicLongitude: 78.129,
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

describe('Geo + Text Civic Duplicate Scorer', () => {
  it('flags open issues within 400m with overlapping keywords and skips resolved items', () => {
    const openNearby = sampleIssue({});
    const resolvedNearby = sampleIssue({ id: 'g2', status: 'resolved_verified' });
    const hits = findGeoDuplicateMatches(
      {
        categoryId: 'water',
        title: 'Water pipe leakage near Goripalayam junction',
        description: 'Drinking water overflowing onto main road',
        latitude: 9.9304,
        longitude: 78.1292,
      },
      [openNearby, resolvedNearby],
    );

    assert.equal(hits.length, 1);
    assert.equal(hits[0]?.complaint.id, 'g1');
    assert.ok((hits[0]?.distanceMeters ?? 9999) <= 200);
  });
});
