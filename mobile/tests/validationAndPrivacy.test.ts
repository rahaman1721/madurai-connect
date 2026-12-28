import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ComplaintInputSchema,
  containsNonCivicServiceRequest,
  normalizeAndValidateIndianMobile,
} from '../src/utils/complaintValidation.ts';
import {
  buildPublicMapUrl,
  filterIssuesWithinRadiusKm,
  findNearbyReferenceAreas,
  isWithinMaduraiDistrictBounds,
  snapCoordinatesForPublicMap,
} from '../src/utils/privacyGeo.ts';
import { buildGeoPhotoEvidence } from '../src/utils/geoPhotoStamp.ts';
import { MADURAI_LOCALITIES, SAMPLE_CIVIC_MAP_COMPLAINTS } from '../src/data/verifiedMaduraiData.ts';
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

  it('rejects fake repeated/sequential phone numbers and normalizes valid +91 numbers', () => {
    assert.equal(normalizeAndValidateIndianMobile('9999999999').valid, false);
    assert.equal(normalizeAndValidateIndianMobile('9876543210').valid, false);
    assert.equal(normalizeAndValidateIndianMobile('1234567890').valid, false);
    const valid = normalizeAndValidateIndianMobile('9842100112');
    assert.equal(valid.valid, true);
    assert.equal(valid.e164, '+919842100112');
    assert.equal(valid.masked, '+91 98****12');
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

  it('dynamically filters Civic Map issues within 2 km as user moves and builds landmark/map references', () => {
    // User standing at Anna Nagar (9.9195, 78.1492) -> only Anna Nagar issue is <= 2 km; Arappalayam (~5.6 km) is excluded
    const fromAnnaNagar = filterIssuesWithinRadiusKm(9.9195, 78.1492, SAMPLE_CIVIC_MAP_COMPLAINTS, 2);
    assert.equal(fromAnnaNagar.some((x) => x.item.id === 'sample-101'), true);
    assert.equal(fromAnnaNagar.some((x) => x.item.id === 'sample-103'), false);

    // User moves to Arappalayam (9.9296, 78.0984) -> 2 km circle moves dynamically and includes sample-103 instead!
    const fromArappalayam = filterIssuesWithinRadiusKm(9.9296, 78.0984, SAMPLE_CIVIC_MAP_COMPLAINTS, 2);
    assert.equal(fromArappalayam.some((x) => x.item.id === 'sample-103'), true);
    assert.equal(fromArappalayam.some((x) => x.item.id === 'sample-101'), false);

    const nearby = findNearbyReferenceAreas(9.9195, 78.1492, MADURAI_LOCALITIES, 3);
    assert.equal(nearby.length, 3);
    assert.equal(nearby[0]?.area.id, 'loc-anna-nagar');
    assert.match(buildPublicMapUrl(9.921, 78.15), /^https:\/\/www\.openstreetmap\.org\/\?mlat=9\.9210&mlon=78\.1500/);

    const geoPhoto = buildGeoPhotoEvidence({
      uri: 'file:///tmp/pothole.jpg',
      latitude: 9.9195,
      longitude: 78.1492,
      accuracyMeters: 14,
      localityName: 'Anna Nagar',
      captureSource: 'camera_live_gps',
      capturedAt: new Date('2026-12-28T13:55:00Z'),
    });
    assert.match(geoPhoto.stampLabel, /Anna Nagar, Madurai/);
    assert.match(geoPhoto.stampLabel, /9\.91950°N, 78\.14920°E \(±14m\)/);
  });
});
