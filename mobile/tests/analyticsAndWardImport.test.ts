import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CIVIC_CATEGORIES, SAMPLE_CIVIC_MAP_COMPLAINTS } from '../src/data/verifiedMaduraiData.ts';
import { buildValidatedComplaintRecord } from '../src/services/complaintService.ts';
import { buildSanitizedCivicCsv, computeCivicAnalytics } from '../src/utils/civicAnalytics.ts';
import { parseVerifiedWardCsv } from '../src/utils/wardImporter.ts';

describe('Civic Analytics & Sanitized CSV Export', () => {
  it('excludes sample records by default and computes real metrics when live reports exist', () => {
    const cleanOnly = computeCivicAnalytics(SAMPLE_CIVIC_MAP_COMPLAINTS, CIVIC_CATEGORIES, false);
    assert.equal(cleanOnly.totalTracked, 0);
    assert.equal(cleanOnly.includesSampleRecords, false);

    const withSamples = computeCivicAnalytics(SAMPLE_CIVIC_MAP_COMPLAINTS, CIVIC_CATEGORIES, true);
    assert.equal(withSamples.totalTracked, 3);
    assert.equal(withSamples.includesSampleRecords, true);
    assert.equal(withSamples.topLocalities.length, 3);
  });

  it('escapes formula injection payloads cleanly in exported civic CSV', () => {
    const injected = buildValidatedComplaintRecord(
      'citizen-1',
      {
        categoryId: 'roads',
        subcategoryId: 'pothole',
        title: '=CMD("calc") Pothole near Tallakulam',
        description: 'Large road hazard right near market corner requiring patch repair.',
        localityName: 'Tallakulam',
        landmark: '+Market Gate',
        severity: 'high',
        isPublicMapVisible: true,
        highwayOverride: false,
      },
      {
        localityId: 'loc-tallakulam',
        exactLatitude: 9.9384,
        exactLongitude: 78.1319,
        photoUris: [],
        language: 'en',
      },
    );

    const csv = buildSanitizedCivicCsv([injected]);
    assert.match(csv, /"'=CMD\(""calc""\) Pothole near Tallakulam"/);
    assert.match(csv, /"'\+Market Gate"/);
  });
});

describe('Madurai Verified Ward Open-Data Importer', () => {
  it('imports valid Madurai ward mappings (1–100) and rejects out-of-range or malformed rows', () => {
    const csv = [
      'locality_name_en,ward_number,zone_name,postal_code',
      'Anna Nagar,42,East Zone,625020',
      'K.K. Nagar,38,East Zone,625020',
      'Bad Ward,150,East Zone,625020',
      'Wrong Pin,12,South Zone,600001',
    ].join('\n');

    const parsed = parseVerifiedWardCsv(csv);
    assert.equal(parsed.imported.length, 2);
    assert.equal(parsed.rejectedRows.length, 2);
    assert.equal(parsed.imported[0]?.wardNumber, 42);
    assert.equal(parsed.rejectedRows[0]?.line, 4);
  });
});
