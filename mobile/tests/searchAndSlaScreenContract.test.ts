import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { filterComplaintsByBilingualQuery } from '../src/utils/civicSearch.ts';
import { evaluateCivicSla } from '../src/utils/slaTracker.ts';
import type { ComplaintRecord } from '../src/types/domain.ts';

function sampleComplaint(overrides: Partial<ComplaintRecord> = {}): ComplaintRecord {
  return {
    id: 'cmp-test-1',
    trackingCode: 'MC-2026-1001',
    userId: 'citizen-demo-1',
    categoryId: 'electricity',
    subcategoryId: 'open_live_wire',
    routedDepartmentId: 'tangedco',
    escalationDepartmentId: null,
    title: 'Exposed live junction box wire',
    description: 'Sparking feeder cable beside Periyar bus stand shelter',
    language: 'en',
    severity: 'emergency',
    localityId: 'periyar',
    localityName: 'Periyar',
    landmark: 'Periyar Bus Stand East Gate',
    wardNumber: 42,
    exactLatitude: 9.9145,
    exactLongitude: 78.1112,
    publicLatitude: 9.915,
    publicLongitude: 78.111,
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

describe('Civic bilingual search & SLA pipeline', () => {
  it('matches complaints via Tamil/Tanglish synonym query and preserves blank-query list', () => {
    const records = [
      sampleComplaint(),
      sampleComplaint({
        id: 'cmp-test-2',
        trackingCode: 'MC-2026-1002',
        categoryId: 'drainage',
        title: 'Blocked stormwater drain',
        description: 'Standing rainwater near Goripalayam Main Bridge',
        localityName: 'Goripalayam',
      }),
    ];

    assert.equal(filterComplaintsByBilingualQuery(records, '   ').length, 2);
    const matches = filterComplaintsByBilingualQuery(records, 'மின்');
    assert.equal(matches.length, 1);
    assert.equal(matches[0]?.id, 'cmp-test-1');
  });

  it('marks overdue emergency complaints and clears SLA once verified resolved', () => {
    const open = sampleComplaint();
    const tenHoursLater = Date.parse('2026-12-28T10:00:00.000Z');
    const openSla = evaluateCivicSla(open, tenHoursLater);
    assert.equal(openSla.targetHours, 4);
    assert.equal(openSla.isOverdue, true);
    assert.match(openSla.escalationHint, /1100/);

    const resolved = sampleComplaint({ status: 'resolved_verified' });
    const resolvedSla = evaluateCivicSla(resolved, tenHoursLater);
    assert.equal(resolvedSla.isOverdue, false);
    assert.equal(resolvedSla.elapsedHours, 0);
  });
});
