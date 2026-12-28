import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { resolveOfficialDepartmentRoute } from '../src/services/routingEngine.ts';
import { requestAiClassification } from '../src/services/aiAssistService.ts';
import {
  OfflineDraftQueueService,
  createMemoryStorageAdapter,
} from '../src/services/offlineDrafts.ts';
import { findPossibleDuplicates } from '../src/utils/duplicateFinder.ts';
import {
  canTransitionStatus,
  validateOfficialReferenceNumber,
} from '../src/utils/complaintValidation.ts';
import { SAMPLE_CIVIC_MAP_COMPLAINTS } from '../src/data/verifiedMaduraiData.ts';

describe('Madurai Verified Department Routing Engine', () => {
  it('routes municipal road potholes to Madurai Corporation with TN Highways escalation', () => {
    const res = resolveOfficialDepartmentRoute({
      categoryId: 'roads',
      subcategoryId: 'pothole',
      title: 'Broken tar road near Sellur bridge',
      description: 'Road eroded heavily after night rain making crossing unsafe.',
      localityName: 'Sellur',
      severity: 'high',
    });
    assert.equal(res.primaryDepartment.id, 'madurai_corp');
    assert.equal(res.escalationDepartment?.id, 'tn_highways');
    assert.equal(res.usedHighwayOverride, false);
    assert.match(res.formattedSummaryEn, /Madurai City Municipal Corporation/);
    assert.match(res.formattedSummaryTa, /மதுரை மாநகராட்சி/);
  });

  it('routes State Highway roads directly to TN Highways when override is active', () => {
    const res = resolveOfficialDepartmentRoute({
      categoryId: 'roads',
      subcategoryId: 'road_damage',
      title: 'Highway median crack near Mattuthavani Ring Road',
      description: 'Damage along state highway stretch needing barriers.',
      localityName: 'Mattuthavani',
      severity: 'high',
      highwayOverride: true,
    });
    assert.equal(res.primaryDepartment.id, 'tn_highways');
    assert.equal(res.usedHighwayOverride, true);
  });

  it('routes exposed live electric wire hazards directly to TNPDCL Minnagam', () => {
    const res = resolveOfficialDepartmentRoute({
      categoryId: 'electricity',
      subcategoryId: 'exposed_wire',
      title: 'Sparking feeder wire hanging above footpath',
      description: 'Exposed cable near junction box poses immediate hazard.',
      localityName: 'Simmakkal',
      severity: 'emergency',
    });
    assert.equal(res.primaryDepartment.id, 'tnpdcl_tangedco');
    assert.equal(res.primaryDepartment.helplineNumber, '9498794987');
  });

  it('routes drinking water issues to TWAD Board (1916)', () => {
    const res = resolveOfficialDepartmentRoute({
      categoryId: 'water',
      subcategoryId: 'pipe_leak',
      title: 'Main drinking water pipeline bursting near K.K. Nagar',
      description: 'Large amount of potable water wasted daily from broken joint.',
      localityName: 'K.K. Nagar',
      severity: 'high',
    });
    assert.equal(res.primaryDepartment.id, 'twad_board');
    assert.equal(res.primaryDepartment.helplineNumber, '1916');
  });
});

describe('Two-Stage Status Lifecycle, AI Consent & Offline Draft Queue', () => {
  it('enforces honest status transitions and valid reference IDs', () => {
    assert.equal(canTransitionStatus('ready_for_official_submission', 'official_channel_opened'), true);
    assert.equal(canTransitionStatus('official_channel_opened', 'submitted_user_confirmed'), true);
    assert.equal(canTransitionStatus('draft', 'resolved_verified'), false);
    assert.equal(validateOfficialReferenceNumber('MDU-2026-8841'), true);
    assert.equal(validateOfficialReferenceNumber('!@'), false);
  });

  it('requires explicit consent before running AI assistance', async () => {
    await assert.rejects(
      () =>
        requestAiClassification({
          consentGranted: false,
          title: 'Sewage overflow',
          description: 'Sewage running across main street',
          locality: 'Goripalayam',
          language: 'en',
        }),
      /Explicit AI assistance consent/,
    );

    const allowed = await requestAiClassification({
      consentGranted: true,
      title: 'Sewage overflow near Goripalayam street',
      description: 'Drainage blocked and wastewater flowing near bus stop.',
      locality: 'Goripalayam',
      language: 'en',
    });
    assert.equal(allowed.suggestedCategoryId, 'drainage');
    assert.equal(allowed.rejected, false);
  });

  it('detects potential nearby duplicates cleanly', () => {
    const matches = findPossibleDuplicates(
      {
        categoryId: 'roads',
        localityName: 'Anna Nagar',
        title: 'Deep pothole near Anna Nagar Main Road junction',
        description: 'Rain-eroded crater slowing two-wheeler traffic.',
      },
      SAMPLE_CIVIC_MAP_COMPLAINTS,
    );
    assert.ok(matches.length >= 1);
    assert.equal(matches[0]?.complaint.id, 'sample-101');
  });

  it('queues offline drafts and syncs valid ones while retaining incomplete drafts', async () => {
    const queue = new OfflineDraftQueueService(createMemoryStorageAdapter());
    await queue.saveDraft({
      localDraftId: 'valid-1',
      categoryId: 'garbage',
      subcategoryId: 'overflowing_bin',
      title: 'Overflowing public garbage bin at Tallakulam market',
      description: 'Garbage bin has not been cleared for three days and attracts stray cattle.',
      localityId: 'loc-tallakulam',
      localityName: 'Tallakulam',
      landmark: 'Near market entrance',
      severity: 'medium',
      exactLatitude: 9.9384,
      exactLongitude: 78.1319,
      photoUris: [],
      isPublicMapVisible: true,
      updatedAt: new Date().toISOString(),
      syncStatus: 'local_only',
    });
    await queue.saveDraft({
      localDraftId: 'incomplete-2',
      categoryId: 'roads',
      subcategoryId: 'pothole',
      title: 'Short',
      description: 'Too short',
      localityId: 'loc-sellur',
      localityName: 'Sellur',
      landmark: '',
      severity: 'low',
      exactLatitude: null,
      exactLongitude: null,
      photoUris: [],
      isPublicMapVisible: true,
      updatedAt: new Date().toISOString(),
      syncStatus: 'local_only',
    });

    const syncedTitles: string[] = [];
    const result = await queue.syncAllDrafts('citizen-1', async (record) => {
      syncedTitles.push(record.title);
    });

    assert.deepEqual(result.syncedIds, ['valid-1']);
    assert.deepEqual(result.failedIds, ['incomplete-2']);
    assert.equal(syncedTitles.length, 1);
    const remaining = await queue.listDrafts();
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0]?.localDraftId, 'incomplete-2');
  });
});
