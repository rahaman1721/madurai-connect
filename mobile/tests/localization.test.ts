import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { EN_STRINGS } from '../src/localization/en.ts';
import { TA_STRINGS } from '../src/localization/ta.ts';
import { CIVIC_CATEGORIES, CIVIC_SUBCATEGORIES, VERIFIED_DEPARTMENTS } from '../src/data/verifiedMaduraiData.ts';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object') {
      keys.push(...collectKeys(v as Record<string, unknown>, path));
    } else {
      assert.ok(typeof v === 'string' && v.trim().length > 0, `Empty translation string at ${path}`);
      keys.push(path);
    }
  }
  return keys.sort();
}

describe('Bilingual Localization & Verified Seed Integrity', () => {
  it('ensures English and Tamil dictionaries have identical keys and non-empty strings', () => {
    const enKeys = collectKeys(EN_STRINGS as unknown as Record<string, unknown>);
    const taKeys = collectKeys(TA_STRINGS as unknown as Record<string, unknown>);
    assert.deepEqual(taKeys, enKeys);
  });

  it('verifies seeded Madurai taxonomy & department dates are complete', () => {
    assert.equal(CIVIC_CATEGORIES.length, 8);
    assert.ok(CIVIC_SUBCATEGORIES.length >= 40);
    assert.equal(VERIFIED_DEPARTMENTS.length, 6);
    for (const dept of VERIFIED_DEPARTMENTS) {
      assert.equal(dept.verificationStatus, 'verified');
      assert.ok(dept.officialPortalUrl || dept.helplineNumber, `Department ${dept.id} needs verified channel`);
    }
  });
});
