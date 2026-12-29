import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateCivicPhotoUri } from '../src/utils/attachmentValidator.ts';
import { findGeoDuplicateMatches } from '../src/utils/geoDuplicateScorer.ts';
import { getMaduraiZoneByWard } from '../src/utils/wardDirectory.ts';
import { sortComplaintsForAdminTriage } from '../src/utils/escalationQueue.ts';
import { buildZoneHeatmapSummary } from '../src/utils/wardHeatmapStats.ts';
import { formatComplaintShareSummary } from '../src/utils/complaintReceiptText.ts';
import { formatChronologicalTimeline } from '../src/utils/timelineFormatter.ts';
import { buildComplaintCardAccessibilityLabel } from '../src/utils/accessibilityLabels.ts';
import type { ComplaintRecord } from '../src/types/domain.ts';

function buildFixture(overrides: Partial<ComplaintRecord> = {}): ComplaintRecord {
  return {
    id: 'e2e-1',
    trackingCode: 'MC-E2E-1',
    userId: 'citizen-1',
    categoryId: 'electricity',
    subcategoryId: 'exposed_wire',
    routedDepartmentId: 'tnpdcl_tangedco',
    escalationDepartmentId: 'tn_cm_helpline',
    title: 'Sparking feeder wire near Periyar Bus Stand',
    description: 'Live wire dangling dangerously low across pedestrian curb',
    language: 'en',
    severity: 'emergency',
    localityId: 'periyar',
    localityName: 'Periyar',
    landmark: 'Periyar Bus Stand West Arch',
    wardNumber: 44,
    exactLatitude: 9.9145,
    exactLongitude: 78.1112,
    publicLatitude: 9.915,
    publicLongitude: 78.111,
    photoUris: ['file:///data/user/0/wire_1.jpg'],
    status: 'submitted_user_confirmed',
    verificationSource: 'user_reported',
    isPublicMapVisible: true,
    isSample: false,
    createdAt: '2026-12-28T00:00:00.000Z',
    updatedAt: '2026-12-28T01:00:00.000Z',
    officialReferences: [],
    timeline: [
      {
        id: 't1',
        status: 'submitted_user_confirmed',
        note: 'Filed to Minnagam',
        verificationSource: 'user_reported',
        createdAt: '2026-12-28T01:00:00.000Z',
      },
    ],
    ...overrides,
  };
}

describe('Madurai Connect v1.4 Civic End-to-End Pipeline', () => {
  it('validates evidence, maps Corporation Zone, scores geo-duplicates, ranks triage queue & formats summary', () => {
    const issue = buildFixture();
    assert.equal(validateCivicPhotoUri(issue.photoUris[0]!).valid, true);
    assert.equal(getMaduraiZoneByWard(issue.wardNumber!).zoneNumber, 3);

    const dupHits = findGeoDuplicateMatches(
      {
        categoryId: 'electricity',
        title: 'Sparking wire near Periyar stand',
        description: 'Live wire hanging low across pedestrian curb',
        latitude: 9.9152,
        longitude: 78.1114,
      },
      [issue],
    );
    assert.equal(dupHits.length, 1);

    const triage = sortComplaintsForAdminTriage([issue], Date.parse('2026-12-28T08:00:00.000Z'));
    assert.equal(triage[0]?.isOverdue, true);
    assert.ok((triage[0]?.triageScore ?? 0) >= 150);

    const heatmap = buildZoneHeatmapSummary([issue]);
    assert.equal(heatmap[0]?.openIssues, 1);

    const timeline = formatChronologicalTimeline(issue.timeline);
    assert.equal(timeline[0]?.sourceLabel, 'Citizen Confirmed');

    const labelTa = buildComplaintCardAccessibilityLabel(issue, 'ta');
    assert.match(labelTa, /MC-E2E-1/);

    const receipt = formatComplaintShareSummary(issue, 'TNPDCL Minnagam');
    assert.match(receipt, /Periyar Bus Stand West Arch/);
  });
});
