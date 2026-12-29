import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatChronologicalTimeline } from '../src/utils/timelineFormatter.ts';

describe('Civic Complaint Timeline Formatter', () => {
  it('orders lifecycle events oldest-first and attaches truthful verification tags', () => {
    const formatted = formatChronologicalTimeline([
      {
        id: 'e2',
        status: 'resolved_verified',
        note: 'Field work checked',
        verificationSource: 'admin_verified',
        createdAt: '2026-12-29T08:00:00.000Z',
      },
      {
        id: 'e1',
        status: 'submitted_user_confirmed',
        note: 'Filed via portal',
        verificationSource: 'user_reported',
        createdAt: '2026-12-28T08:00:00.000Z',
      },
    ]);

    assert.equal(formatted[0]?.id, 'e1');
    assert.equal(formatted[0]?.sourceLabel, 'Citizen Confirmed');
    assert.equal(formatted[1]?.id, 'e2');
    assert.equal(formatted[1]?.sourceLabel, 'Admin Verified');
  });
});
