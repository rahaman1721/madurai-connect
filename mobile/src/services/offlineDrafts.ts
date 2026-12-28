import type { ComplaintRecord, OfflineDraft } from '../types/domain.ts';
import { ComplaintInputSchema } from '../utils/complaintValidation.ts';
import { snapCoordinatesForPublicMap } from '../utils/privacyGeo.ts';
import { resolveOfficialDepartmentRoute } from './routingEngine.ts';

export interface KeyValueStorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

const DRAFTS_STORAGE_KEY = 'madurai_connect_offline_drafts_v1';

export function createMemoryStorageAdapter(): KeyValueStorageAdapter {
  const store = new Map<string, string>();
  return {
    async getItem(key) {
      return store.get(key) ?? null;
    },
    async setItem(key, value) {
      store.set(key, value);
    },
    async removeItem(key) {
      store.delete(key);
    },
  };
}

export class OfflineDraftQueueService {
  private readonly storage: KeyValueStorageAdapter;

  constructor(storage: KeyValueStorageAdapter) {
    this.storage = storage;
  }

  async listDrafts(): Promise<OfflineDraft[]> {
    const raw = await this.storage.getItem(DRAFTS_STORAGE_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as OfflineDraft[]) : [];
    } catch {
      return [];
    }
  }

  async saveDraft(draft: OfflineDraft): Promise<OfflineDraft[]> {
    const existing = await this.listDrafts();
    const filtered = existing.filter((d) => d.localDraftId !== draft.localDraftId);
    const updated = [draft, ...filtered];
    await this.storage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  }

  async removeDraft(localDraftId: string): Promise<OfflineDraft[]> {
    const existing = await this.listDrafts();
    const updated = existing.filter((d) => d.localDraftId !== localDraftId);
    await this.storage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(updated));
    return updated;
  }

  /**
   * Validates and promotes queued offline drafts into ready-to-submit ComplaintRecords when connectivity returns.
   */
  async syncAllDrafts(
    userId: string,
    submitRecord: (record: ComplaintRecord) => Promise<void>,
  ): Promise<{ syncedIds: string[]; failedIds: string[] }> {
    const drafts = await this.listDrafts();
    const syncedIds: string[] = [];
    const failedIds: string[] = [];

    for (const draft of drafts) {
      const parsed = ComplaintInputSchema.safeParse({
        categoryId: draft.categoryId,
        subcategoryId: draft.subcategoryId,
        title: draft.title,
        description: draft.description,
        localityName: draft.localityName,
        landmark: draft.landmark,
        severity: draft.severity,
        isPublicMapVisible: draft.isPublicMapVisible,
      });

      if (!parsed.success) {
        failedIds.push(draft.localDraftId);
        continue;
      }

      const route = resolveOfficialDepartmentRoute({
        categoryId: parsed.data.categoryId,
        subcategoryId: parsed.data.subcategoryId,
        title: parsed.data.title,
        description: parsed.data.description,
        localityName: parsed.data.localityName,
        landmark: parsed.data.landmark,
        severity: parsed.data.severity,
      });

      const snapped = snapCoordinatesForPublicMap(draft.exactLatitude, draft.exactLongitude);
      const now = new Date().toISOString();
      const record: ComplaintRecord = {
        id: `cmp-${draft.localDraftId}`,
        trackingCode: `MDU-${Date.now().toString(36).toUpperCase()}`,
        userId,
        categoryId: parsed.data.categoryId,
        subcategoryId: parsed.data.subcategoryId,
        routedDepartmentId: route.primaryDepartment.id,
        escalationDepartmentId: route.escalationDepartment?.id ?? null,
        title: parsed.data.title,
        description: parsed.data.description,
        language: 'en',
        severity: parsed.data.severity,
        localityId: draft.localityId,
        localityName: parsed.data.localityName,
        landmark: parsed.data.landmark,
        wardNumber: null,
        exactLatitude: draft.exactLatitude,
        exactLongitude: draft.exactLongitude,
        publicLatitude: snapped?.latitude ?? null,
        publicLongitude: snapped?.longitude ?? null,
        photoUris: draft.photoUris,
        status: 'ready_for_official_submission',
        verificationSource: 'system_local',
        isPublicMapVisible: parsed.data.isPublicMapVisible,
        isSample: false,
        createdAt: now,
        updatedAt: now,
        officialReferences: [],
        timeline: [
          {
            id: `evt-${Date.now()}`,
            status: 'ready_for_official_submission',
            note: 'Synced from offline draft queue; ready for official department handoff.',
            verificationSource: 'system_local',
            createdAt: now,
          },
        ],
      };

      await submitRecord(record);
      await this.removeDraft(draft.localDraftId);
      syncedIds.push(draft.localDraftId);
    }

    return { syncedIds, failedIds };
  }
}
