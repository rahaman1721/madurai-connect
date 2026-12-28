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
  resolveComplaintByActor,
  syncComplaintToSupabase,
  updateComplaintStatusByAdmin,
} from '../services/complaintService.ts';
import { OfflineDraftQueueService } from '../services/offlineDrafts.ts';

const draftQueue = new OfflineDraftQueueService(asyncStorageAdapter);

export interface UserLocationState {
  latitude: number;
  longitude: number;
  accuracyMeters?: number | null;
  localityId: string;
  localityName: string;
  isGpsLive: boolean;
}

interface AppState {
  hasCompletedOnboarding: boolean;
  isAuthenticated: boolean;
  isGuestPreview: boolean;
  isPhoneVerified: boolean;
  accountRole: 'citizen' | 'admin';
  adminIdCode: string | null;
  userId: string;
  displayName: string;
  phoneMask: string;
  language: LanguageCode;
  themePreference: ThemePreference;
  userLocation: UserLocationState | null;
  complaints: ComplaintRecord[];
  drafts: OfflineDraft[];
  notifications: CitizenNotification[];
  selectedComplaintId: string | null;

  setLanguage: (lang: LanguageCode) => void;
  setThemePreference: (pref: ThemePreference) => void;
  setUserLocation: (loc: UserLocationState) => void;
  completeOnboarding: () => void;
  signInUser: (userId: string, phoneMask: string, displayName?: string) => void;
  verifyCitizenReporter: (displayName: string, phoneMask: string, userId?: string) => void;
  signInAdmin: (adminIdCode: string, displayName: string, userId?: string) => void;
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
  resolveComplaintAsCitizen: (complaintId: string, note?: string) => void;
  reopenComplaint: (complaintId: string, note?: string) => void;
  adminUpdateComplaintStatus: (
    complaintId: string,
    nextStatus: 'acknowledged_verified' | 'in_progress_verified' | 'resolved_verified' | 'reopened',
    note?: string,
  ) => void;
  toggleComplaintMapVisibility: (complaintId: string) => void;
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
  hasCompletedOnboarding: true,
  isAuthenticated: false,
  isGuestPreview: true,
  isPhoneVerified: false,
  accountRole: 'citizen',
  adminIdCode: null,
  userId: 'citizen-open',
  displayName: 'Madurai Citizen',
  phoneMask: '',
  language: 'en',
  themePreference: 'light',
  userLocation: {
    latitude: 9.9195,
    longitude: 78.1492,
    localityId: 'loc-anna-nagar',
    localityName: 'Anna Nagar',
    isGpsLive: false,
  },
  complaints: [...SAMPLE_CIVIC_MAP_COMPLAINTS],
  drafts: [],
  notifications: INITIAL_NOTIFICATIONS,
  selectedComplaintId: null,

  setLanguage: (language) => set({ language }),
  setThemePreference: (themePreference) => set({ themePreference }),
  setUserLocation: (userLocation) => set({ userLocation }),
  completeOnboarding: () => set({ hasCompletedOnboarding: true }),

  signInUser: (userId, phoneMask, displayName = 'Madurai Citizen') =>
    set({
      hasCompletedOnboarding: true,
      isAuthenticated: true,
      isGuestPreview: false,
      isPhoneVerified: true,
      accountRole: 'citizen',
      adminIdCode: null,
      userId,
      displayName,
      phoneMask,
    }),

  verifyCitizenReporter: (displayName, phoneMask, userId) =>
    set((state) => ({
      isAuthenticated: true,
      isGuestPreview: false,
      isPhoneVerified: true,
      userId: userId ?? (state.userId === 'citizen-open' ? `citizen-${Date.now().toString(36)}` : state.userId),
      displayName,
      phoneMask,
    })),

  signInAdmin: (adminIdCode, displayName, userId) =>
    set({
      hasCompletedOnboarding: true,
      isAuthenticated: true,
      isGuestPreview: false,
      accountRole: 'admin',
      adminIdCode,
      userId: userId ?? `admin-${adminIdCode.toLowerCase()}`,
      displayName,
      phoneMask: `Admin ID: ${adminIdCode}`,
    }),

  enterGuestPreview: () =>
    set({
      hasCompletedOnboarding: true,
      isAuthenticated: false,
      isGuestPreview: true,
      accountRole: 'citizen',
      adminIdCode: null,
      userId: 'guest-preview',
    }),

  signOut: () =>
    set({
      isAuthenticated: false,
      isGuestPreview: true,
      isPhoneVerified: false,
      accountRole: 'citizen',
      adminIdCode: null,
      userId: 'citizen-open',
      displayName: 'Madurai Citizen',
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

  resolveComplaintAsCitizen: (complaintId, note) =>
    set((state) => ({
      complaints: state.complaints.map((c) =>
        c.id === complaintId ? resolveComplaintByActor(c, 'citizen', note) : c,
      ),
      notifications: [
        {
          id: `notif-res-${Date.now()}`,
          titleEn: 'Complaint Marked Resolved (Citizen Confirmed)',
          titleTa: 'புகார் தீர்க்கப்பட்டதாக குடிமகன் உறுதிப்படுத்தினார்',
          bodyEn: note?.trim() || 'Marked resolved by reporting citizen.',
          bodyTa: note?.trim() || 'குடிமகன் புகார் தீர்க்கப்பட்டதாக உறுதி செய்தார்.',
          relatedComplaintId: complaintId,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...state.notifications,
      ],
    })),

  reopenComplaint: (complaintId, note) =>
    set((state) => ({
      complaints: state.complaints.map((c) =>
        c.id === complaintId ? updateComplaintStatusByAdmin(c, 'reopened', note || 'Reopened for follow-up.') : c,
      ),
    })),

  adminUpdateComplaintStatus: (complaintId, nextStatus, note) =>
    set((state) => ({
      complaints: state.complaints.map((c) =>
        c.id === complaintId ? updateComplaintStatusByAdmin(c, nextStatus, note) : c,
      ),
      notifications: [
        {
          id: `notif-adm-${Date.now()}`,
          titleEn: `Admin Status Update: ${nextStatus}`,
          titleTa: `நிர்வாக நிலை மாற்றம்: ${nextStatus}`,
          bodyEn: note?.trim() || `Updated by Admin ID ${state.adminIdCode ?? 'ADMIN'}.`,
          bodyTa: note?.trim() || `நிர்வாகி நிலையைப் புதுப்பித்தார்.`,
          relatedComplaintId: complaintId,
          isRead: false,
          createdAt: new Date().toISOString(),
        },
        ...state.notifications,
      ],
    })),

  toggleComplaintMapVisibility: (complaintId) =>
    set((state) => ({
      complaints: state.complaints.map((c) =>
        c.id === complaintId ? { ...c, isPublicMapVisible: !c.isPublicMapVisible } : c,
      ),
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
