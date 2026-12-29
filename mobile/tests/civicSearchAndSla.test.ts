import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SAMPLE_CIVIC_MAP_COMPLAINTS } from '../src/data/verifiedMaduraiData.ts';
import { filterComplaintsByBilingualQuery } from '../src/utils/civicSearch.ts';
import { evaluateCivicSla } from '../src/utils/slaTracker.ts';

describe('Bilingual Tanglish/Tamil Civic Search & SLA Tracker', () => {
  it('matches Tanglish queries cleanly across English civic issue descriptions', () => {
    const drainMatches = filterComplaintsByBilingualQuery(SAMPLE_CIVIC_MAP_COMPLAINTS, 'saakkadai');
    assert.equal(drainMatches.some((r) => r.id === 'sample-102'), true);

    const wireMatches = filterComplaintsByBilingualQuery(SAMPLE_CIVIC_MAP_COMPLAINTS, 'thanthi');
    assert.equal(wireMatches.some((r) => r.id === 'sample-103'), true);
  });

  it('flags overdue emergency complaints and marks resolved issues clear of escalation', () => {
    const emergency = SAMPLE_CIVIC_MAP_COMPLAINTS.find((r) => r.id === 'sample-103')!;
    const sixHoursLater = Date.parse(emergency.createdAt) + 6 * 3_600_000;
    const overdue = evaluateCivicSla(emergency, sixHoursLater);
    assert.equal(overdue.targetHours, 4);
    assert.equal(overdue.isOverdue, true);
    assert.match(overdue.escalationHint, /CM Helpline 1100/);

    const resolved = evaluateCivicSla({ ...emergency, status: 'resolved_verified' }, sixHoursLater);
    assert.equal(resolved.isOverdue, false);
  });
});
