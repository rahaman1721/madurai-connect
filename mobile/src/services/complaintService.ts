import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CapturedPhotoEvidence, ComplaintRecord, OfficialSubmissionReference } from '../types/domain.ts';
import {
  ComplaintInputSchema,
  canTransitionStatus,
  validateOfficialReferenceNumber,
  type ValidatedComplaintInput,
} from '../utils/complaintValidation.ts';
import { snapCoordinatesForPublicMap } from '../utils/privacyGeo.ts';
import { resolveOfficialDepartmentRoute } from './routingEngine.ts';
import { getSupabaseClient } from './supabaseClient.ts';
import type { KeyValueStorageAdapter } from './offlineDrafts.ts';

export const asyncStorageAdapter: KeyValueStorageAdapter = {
  getItem: (k) => AsyncStorage.getItem(k),
  setItem: (k, v) => AsyncStorage.setItem(k, v),
  removeItem: (k) => AsyncStorage.removeItem(k),
};

export function buildValidatedComplaintRecord(
  userId: string,
  input: ValidatedComplaintInput,
  options: {
    localityId: string | null;
    exactLatitude: number | null;
    exactLongitude: number | null;
    photoUris: string[];
    geoPhotos?: CapturedPhotoEvidence[];
    language: 'en' | 'ta';
  },
): ComplaintRecord {
  const validated = ComplaintInputSchema.parse(input);
  const route = resolveOfficialDepartmentRoute({
    categoryId: validated.categoryId,
    subcategoryId: validated.subcategoryId,
    title: validated.title,
    description: validated.description,
    localityName: validated.localityName,
    landmark: validated.landmark,
    severity: validated.severity,
    highwayOverride: validated.highwayOverride,
  });

  const snapped = snapCoordinatesForPublicMap(options.exactLatitude, options.exactLongitude);
  const now = new Date().toISOString();
  const shortRand = Math.random().toString(36).slice(2, 6).toUpperCase();

  return {
    id: `cmp-${Date.now()}-${shortRand}`,
    trackingCode: `MDU-${new Date().getFullYear().toString().slice(-2)}-${shortRand}`,
    userId,
    categoryId: validated.categoryId,
    subcategoryId: validated.subcategoryId,
    routedDepartmentId: route.primaryDepartment.id,
    escalationDepartmentId: route.escalationDepartment?.id ?? null,
    title: validated.title,
    description: validated.description,
    language: options.language,
    severity: validated.severity,
    localityId: options.localityId,
    localityName: validated.localityName,
    landmark: validated.landmark,
    wardNumber: null,
    exactLatitude: options.exactLatitude,
    exactLongitude: options.exactLongitude,
    publicLatitude: snapped?.latitude ?? null,
    publicLongitude: snapped?.longitude ?? null,
    photoUris: options.photoUris,
    geoPhotos: options.geoPhotos,
    status: 'ready_for_official_submission',
    verificationSource: 'system_local',
    isPublicMapVisible: validated.isPublicMapVisible,
    isSample: false,
    createdAt: now,
    updatedAt: now,
    officialReferences: [],
    timeline: [
      {
        id: `evt-${Date.now()}`,
        status: 'ready_for_official_submission',
        note: `Prepared and routed to ${route.primaryDepartment.nameEn}.`,
        verificationSource: 'system_local',
        createdAt: now,
      },
    ],
  };
}

export function applyOfficialChannelOpened(record: ComplaintRecord): ComplaintRecord {
  if (!canTransitionStatus(record.status, 'official_channel_opened')) {
    return record;
  }
  const now = new Date().toISOString();
  return {
    ...record,
    status: 'official_channel_opened',
    updatedAt: now,
    timeline: [
      ...record.timeline,
      {
        id: `evt-${Date.now()}`,
        status: 'official_channel_opened',
        note: 'Official portal or helpline launched by citizen (not yet confirmed filed).',
        verificationSource: 'user_reported',
        createdAt: now,
      },
    ],
  };
}

export function confirmUserOfficialSubmission(
  record: ComplaintRecord,
  referenceNumber: string,
  channel: OfficialSubmissionReference['submissionChannel'],
  receiptNote: string | null = null,
): ComplaintRecord {
  if (!validateOfficialReferenceNumber(referenceNumber)) {
    throw new Error('Official reference number must be 4–64 alphanumeric/dash characters.');
  }
  if (!canTransitionStatus(record.status, 'submitted_user_confirmed')) {
    throw new Error(`Cannot transition from ${record.status} to submitted_user_confirmed.`);
  }
  const now = new Date().toISOString();
  const ref: OfficialSubmissionReference = {
    id: `ref-${Date.now()}`,
    departmentId: record.routedDepartmentId,
    referenceNumber: referenceNumber.trim(),
    submissionChannel: channel,
    submittedAt: now,
    receiptNote,
    verificationSource: 'user_reported',
  };

  return {
    ...record,
    status: 'submitted_user_confirmed',
    verificationSource: 'user_reported',
    updatedAt: now,
    officialReferences: [...record.officialReferences, ref],
    timeline: [
      ...record.timeline,
      {
        id: `evt-${Date.now()}`,
        status: 'submitted_user_confirmed',
        note: `Citizen recorded official reference #${ref.referenceNumber}.`,
        verificationSource: 'user_reported',
        createdAt: now,
      },
    ],
  };
}

export function resolveComplaintByActor(
  record: ComplaintRecord,
  actorRole: 'citizen' | 'admin',
  note?: string,
): ComplaintRecord {
  if (!canTransitionStatus(record.status, 'resolved_verified')) {
    throw new Error(`Cannot resolve complaint from status ${record.status}.`);
  }
  const now = new Date().toISOString();
  const verificationSource = actorRole === 'admin' ? 'admin_verified' : 'user_reported';
  const defaultNote =
    actorRole === 'admin'
      ? 'Marked resolved after Admin inspection.'
      : 'Citizen confirmed issue is resolved on ground.';

  return {
    ...record,
    status: 'resolved_verified',
    verificationSource,
    updatedAt: now,
    timeline: [
      ...record.timeline,
      {
        id: `evt-${Date.now()}`,
        status: 'resolved_verified',
        note: note?.trim() || defaultNote,
        verificationSource,
        createdAt: now,
      },
    ],
  };
}

export function updateComplaintStatusByAdmin(
  record: ComplaintRecord,
  nextStatus: 'acknowledged_verified' | 'in_progress_verified' | 'resolved_verified' | 'reopened',
  note?: string,
): ComplaintRecord {
  const now = new Date().toISOString();
  return {
    ...record,
    status: nextStatus,
    verificationSource: 'admin_verified',
    updatedAt: now,
    timeline: [
      ...record.timeline,
      {
        id: `evt-${Date.now()}`,
        status: nextStatus,
        note: note?.trim() || `Admin updated civic status to ${nextStatus}.`,
        verificationSource: 'admin_verified',
        createdAt: now,
      },
    ],
  };
}

export async function syncComplaintToSupabase(record: ComplaintRecord): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  await client.from('complaints').upsert({
    id: record.id,
    tracking_code: record.trackingCode,
    user_id: record.userId,
    category_id: record.categoryId,
    subcategory_id: record.subcategoryId,
    routed_department_id: record.routedDepartmentId,
    title: record.title,
    description: record.description,
    language: record.language,
    severity: record.severity,
    locality_name: record.localityName,
    landmark: record.landmark || null,
    ward_number: record.wardNumber,
    exact_latitude: record.exactLatitude,
    exact_longitude: record.exactLongitude,
    public_latitude: record.publicLatitude,
    public_longitude: record.publicLongitude,
    status: record.status,
    verification_source: record.verificationSource,
    is_public_map_visible: record.isPublicMapVisible,
  });
}
