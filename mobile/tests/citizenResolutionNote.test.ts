import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeCitizenResolutionNote } from '../src/utils/citizenResolutionNote.ts';

describe('sanitizeCitizenResolutionNote', () => {
  it('rejects overly short closure notes under 8 characters', () => {
    const res = sanitizeCitizenResolutionNote('  fixed ');
    assert.equal(res.valid, false);
  });

  it('masks Indian mobile numbers and Aadhaar strings leaked inside closure notes', () => {
    const res = sanitizeCitizenResolutionNote(
      'Road pothole patched cleanly. Call me at +91 9876543210 or Aadhaar 1234 5678 9012 if needed.',
    );
    assert.equal(res.valid, true);
    assert.ok(!res.sanitizedNote.includes('9876543210'));
    assert.ok(!res.sanitizedNote.includes('1234 5678 9012'));
    assert.ok(res.sanitizedNote.includes('[redacted]'));
  });
});
