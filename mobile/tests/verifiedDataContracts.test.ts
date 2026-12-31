import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MADURAI_LOCALITIES,
  SAMPLE_CIVIC_MAP_COMPLAINTS,
  VERIFIED_DEPARTMENTS,
} from '../src/data/verifiedMaduraiData.ts';

describe('Madurai Verified Seed Contracts & Sample Privacy Guarantees', () => {
  it('ensures every seeded Madurai locality uses valid 625xxx postal codes and admin_verified source', () => {
    assert.equal(MADURAI_LOCALITIES.length, 12);
    for (const loc of MADURAI_LOCALITIES) {
      assert.match(loc.postalCode ?? '', /^625\d{3}$/, `Invalid postal code on ${loc.localityNameEn}`);
      assert.equal(loc.verificationSource, 'admin_verified');
    }
  });

  it('ensures verified department portals use HTTPS URLs and demo map records strip exact GPS', () => {
    for (const dept of VERIFIED_DEPARTMENTS) {
      assert.equal(dept.verificationStatus, 'verified');
      if (dept.officialPortalUrl) {
        assert.ok(dept.officialPortalUrl.startsWith('https://'), `Non-HTTPS portal on ${dept.id}`);
      }
    }
    for (const sample of SAMPLE_CIVIC_MAP_COMPLAINTS) {
      assert.equal(sample.isSample, true);
      assert.equal(sample.exactLatitude, null);
      assert.equal(sample.exactLongitude, null);
    }
  });
});
