import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildComplaintCardAccessibilityLabel } from '../src/utils/accessibilityLabels.ts';

describe('Bilingual Screen-Reader Accessibility Labels', () => {
  it('constructs English and Tamil WCAG screen-reader descriptions', () => {
    const sample = {
      trackingCode: 'MC-2026-77',
      title: 'Exposed power cable',
      localityName: 'Periyar',
      severity: 'emergency' as const,
      status: 'submitted_user_confirmed' as const,
    };
    assert.match(buildComplaintCardAccessibilityLabel(sample, 'en'), /Complaint MC-2026-77 in Periyar/);
    assert.match(buildComplaintCardAccessibilityLabel(sample, 'ta'), /புகார் MC-2026-77/);
  });
});
