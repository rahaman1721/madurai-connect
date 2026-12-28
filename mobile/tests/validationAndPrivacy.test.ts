import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ComplaintInputSchema,
  containsNonCivicServiceRequest,
} from '../src/utils/complaintValidation.ts';
import {
  isWithinMaduraiDistrictBounds,
  snapCoordinatesForPublicMap,
} from '../src/utils/privacyGeo.ts';
import { isDevAuthBypassAllowed } from '../src/services/supabaseClient.ts';

describe('Civic Complaint Validation & Scope Guardrails', () => {
  it('accepts a valid Madurai public infrastructure complaint', () => {
    const parsed = ComplaintInputSchema.safeParse({
      categoryId: 'roads',
      subcategoryId: 'pothole',
      title: 'Deep waterlogged pothole near Anna Bus Stand',
      description: 'Large crater forming across the main two-wheeler lane causing sudden braking every evening.',
      localityName: 'Anna Nagar',
      landmark: 'Opposite Corporation Park',
      severity: 'high',
      isPublicMapVisible: true,
    });
    assert.equal(parsed.success, true);
  });

  it('blocks private domestic/commercial service repair requests', () => {
    assert.equal(containsNonCivicServiceRequest('Need urgent AC repair at my apartment'), true);
    const parsed = ComplaintInputSchema.safeParse({
      categoryId: 'electricity',
      subcategoryId: 'frequent_power_cut',
      title: 'AC repair and home wiring technician needed',
      description: 'Looking for an AC mechanic and house plumber near Anna Nagar urgently.',
      localityName: 'Anna Nagar',
      severity: 'medium',
    });
    assert.equal(parsed.success, false);
  });

  it('rejects mismatched subcategory and category pairs', () => {
    const parsed = ComplaintInputSchema.safeParse({
      categoryId: 'water',
      subcategoryId: 'pothole',
      title: 'Street condition broken badly here',
      description: 'Trying to file a road issue under drinking water category should fail.',
      localityName: 'Tallakulam',
      severity: 'medium',
    });
    assert.equal(parsed.success, false);
  });
});

describe('Privacy-Safe Map Grid Snapping & Auth Guards', () => {
  it('snaps exact coordinates onto ~330m public grid without leaking exact pin', () => {
    const snapped = snapCoordinatesForPublicMap(9.919542, 78.149218);
    assert.ok(snapped);
    assert.notEqual(snapped.latitude, 9.919542);
    assert.notEqual(snapped.longitude, 78.149218);
    assert.ok(Math.abs(snapped.latitude - 9.919542) <= 0.003);
    assert.ok(Math.abs(snapped.longitude - 78.149218) <= 0.003);
  });

  it('verifies Madurai coordinate boundaries accurately', () => {
    assert.equal(isWithinMaduraiDistrictBounds(9.9252, 78.1198), true);
    assert.equal(isWithinMaduraiDistrictBounds(13.0827, 80.2707), false); // Chennai
  });

  it('keeps dev auth bypass disabled by default and blocks it in production', () => {
    assert.equal(isDevAuthBypassAllowed({}), false);
    assert.equal(isDevAuthBypassAllowed({ EXPO_PUBLIC_ENABLE_DEV_AUTH: 'true', NODE_ENV: 'production' }), false);
    assert.equal(isDevAuthBypassAllowed({ EXPO_PUBLIC_ENABLE_DEV_AUTH: 'true', NODE_ENV: 'development' }), true);
  });
});
