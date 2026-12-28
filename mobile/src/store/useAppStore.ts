import { create } from 'zustand';
import {
  SAMPLE_CIVIC_MAP_COMPLAINTS,
} from '../data/verifiedMaduraiData.ts';
import type {
  CitizenNotification,
  ComplaintRecord,
  LanguageCode,
  OfflineDraft,
  ThemePreference,
} from '../types/domain.ts';
import {
  applyOfficialChannelOpened,
  asyncStorageAdapter,
  confirmUserOfficialSubmission,
  syncComplaintToSupabase,
} from '../services/complaintService.ts';
import { OfflineDraftQueueService } from '../services/offlineDrafts.ts';

const draftQueue = new OfflineDraftQueueService(asyncStorageAdapter);

interface AppState {
  hasCompletedOnboarding: boolean;
  isAuthenticated: boolean;
  isGuestPreview: boolean;
  userId: string;
  phoneMask: string;
  language: LanguageCode;
  themePreference: ThemePreference;
  complaints: ComplaintRecord[];
  drafts: OfflineDraft[];
  notifications: CitizenNotification[];
  selectedComplaintId: string | null;

  setLanguage: (lang: LanguageCode) => void;
  setThemePreference: (pref: ThemePreference) => void;
  completeOnboarding: () => void;
  signInUser: (userId: string, phoneMask: string) => void;
  enterGuestPreview: () => void;
  signOut: () => void;

  loadDrafts: () => Promise<void>;
  saveDraft: (draft: OfflineDraft) => Promise<void>;
  deleteDraft: (localDraftId: string) => Promise<void>;
  addComplaint: (record: ComplaintRecord) => Promise<void>;
  markChannelOpened: (complaintId: string) => void;
  confirmOfficialSubmission: (
    complaintId: string,
    referenceNumber: string,
    channel: 'official_handoff_portal_link' | 'official_helpline_call' | 'assisted_email_draft' | 'future_authorized_api',
  ) => void;
  syncAllDrafts: () => Promise<{ syncedIds: string[]; failedIds: string[] }>;
  selectComplaint: (complaintId: string | null) => void;
  markNotificationRead: (id: string) => void;
  addNotification: (notif: CitizenNotification) => void;
  wipeLocalCitizenData: () => void;
}

const INITIAL_NOTIFICATIONS: CitizenNotification[] = [
  {
    id: 'notif-welcome',
    titleEn: 'Verified Madurai Directory Ready',
    titleTa: 'சரிபார்க்கப்பட்ட மதுரை துறை பட்டியல் தயார்',
    bodyEn:
      'Remember: Madurai Connect helps prepare and track civic grievances, and hands you off directly to official government channels.',
    bodyTa:
      'குறிப்பு: மதுரை கனெக்ட் உங்கள் புகாரைத் தயார்படுத்தி அதிகாரப்பூர்வ அரசு தளங்களுக்கு வழிநடத்தும் சுயாதீன செயலியாகும்.',
    isRead: false,
    createdAt: '2026-12-28T08:00:00Z',
  },
];

export const useAppStore = create<AppState>((set, get) => ({
  hasCompletedOnboarding: false,
  isAuthenticated: false,
  isGuestPreview: false,
  userId: 'guest',
  phoneMask: '',
  language: 'en',
  themePreference: 'light',
  complaints: [...SAMPLE_CIVIC_MAP_COMPLAINTS],
  drafts: [],
  notifications: INITIAL_NOTIFICATIONS,
  selectedComplaintId: null,

  setLanguage: (language) => set({ language }),
  setThemePreference: (themePreference) => set({ themePreference }),
  completeOnboarding: () => set({ hasCompletedOnboarding: true }),

  signInUser: (userId, phoneMask) =>
    set({
      hasCompletedOnboarding: true,
      isAuthenticated: true,
      isGuestPreview: false,
      userId,
      phoneMask,
    }),

  enterGuestPreview: () =>
    set({
      hasCompletedOnboarding: true,
      isAuthenticated: false,
      isGuestPreview: true,
      userId: 'guest-preview',
    }),

  signOut: () =>
    set({
      isAuthenticated: false,
      isGuestPreview: false,
      userId: 'guest',
      phoneMask: '',
    }),

  loadDrafts: async () => {
    const drafts = await draftQueue.listDrafts();
    set({ drafts });
  },

  saveDraft: async (draft) => {
    const drafts = await draftQueue.saveDraft(draft);
    set({ drafts });
  },

  deleteDraft: async (localDraftId) => {
    const drafts = await draftQueue.removeDraft(localDraftId);
    set({ drafts });
  },

  addComplaint: async (record) => {
    set((state) => ({
      complaints: [record, ...state.complaints],
      selectedComplaintId: record.id,
      notifications: [
        {
          id: `notif-${Date.now()}`,
          titleEn: `Issue Ready: ${record.trackingCode}`,
          titleTa: `புகார் தயார்: ${record.trackingCode}`,
          bodyEn: `Routed for ${record.localityName}. Open the official channel next to complete filing.`,
          bodyTa: `${record.localityName} பகுதிப் புகார் தயார். அடுத்து அதிகாரப்பூர்வ தளத்தில் சமர்ப்பிக்கவும்.`,
          relatedComplaintId: record.id,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...state.notifications,
      ],
    }));
    await syncComplaintToSupabase(record).catch(() => {});
  },

  markChannelOpened: (complaintId) =>
    set((state) => ({
      complaints: state.complaints.map((c) => (c.id === complaintId ? applyOfficialChannelOpened(c) : c)),
    })),

  confirmOfficialSubmission: (complaintId, referenceNumber, channel) =>
    set((state) => ({
      complaints: state.complaints.map((c) =>
        c.id === complaintId ? confirmUserOfficialSubmission(c, referenceNumber, channel) : c,
      ),
      notifications: [
        {
          id: `notif-ref-${Date.now()}`,
          titleEn: 'Official Reference Saved (User Confirmed)',
          titleTa: 'அதிகாரப்பூர்வ புகார் எண் சேமிக்கப்பட்டது',
          bodyEn: `Recorded acknowledgement #${referenceNumber.trim()} for follow-up.`,
          bodyTa: `புகார் எண் #${referenceNumber.trim()} பதிவு செய்யப்பட்டது.`,
          relatedComplaintId: complaintId,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...state.notifications,
      ],
    })),

  syncAllDrafts: async () => {
    const userId = get().userId;
    const res = await draftQueue.syncAllDrafts(userId, async (record) => {
      await get().addComplaint(record);
    });
    const drafts = await draftQueue.listDrafts();
    set({ drafts });
    return res;
  },

  selectComplaint: (selectedComplaintId) => set({ selectedComplaintId }),

  markNotificationRead: (id) =>
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    })),

  addNotification: (notif) =>
    set((state) => ({ notifications: [notif, ...state.notifications] })),

  wipeLocalCitizenData: () =>
    set({
      complaints: [...SAMPLE_CIVIC_MAP_COMPLAINTS],
      drafts: [],
      isAuthenticated: false,
      isGuestPreview: false,
      userId: 'guest',
      phoneMask: '',
    }),
}));
