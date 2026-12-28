export type LanguageCode = 'en' | 'ta';

export type ThemePreference = 'system' | 'light' | 'dark';

export type SeverityLevel = 'low' | 'medium' | 'high' | 'emergency';

export type ComplaintStatus =
  | 'draft'
  | 'ready_for_official_submission'
  | 'official_channel_opened'
  | 'submitted_user_confirmed'
  | 'acknowledged_verified'
  | 'in_progress_verified'
  | 'resolved_verified'
  | 'reopened';

export type UserAccountRole = 'citizen' | 'admin';

export type AdminAccountRole = 'super_admin' | 'civic_moderator';

export type VerificationSource =
  | 'system_local'
  | 'user_reported'
  | 'admin_verified'
  | 'authorized_api';

export type SubmissionMode =
  | 'official_handoff_portal_link'
  | 'official_helpline_call'
  | 'assisted_email_draft'
  | 'future_authorized_api';

export interface CivicCategory {
  id: string;
  nameEn: string;
  nameTa: string;
  iconKey: string;
  accentColor: string;
  sortOrder: number;
  isActive: boolean;
}

export interface CivicSubcategory {
  id: string;
  categoryId: string;
  nameEn: string;
  nameTa: string;
  defaultSeverity: SeverityLevel;
  requiresEmergencyBanner: boolean;
}

export interface VerifiedDepartment {
  id: string;
  nameEn: string;
  nameTa: string;
  shortCode: string;
  descriptionEn: string;
  descriptionTa: string;
  officialWebsiteUrl: string | null;
  officialPortalUrl: string | null;
  helplineNumber: string | null;
  whatsappNumber: string | null;
  officialEmail: string | null;
  submissionMode: SubmissionMode;
  verificationStatus: 'verified' | 'needs_review' | 'unverified';
  lastVerifiedDate: string;
  sourceNotes: string;
}

export interface DepartmentMapping {
  id: string;
  categoryId: string;
  subcategoryId: string | null;
  departmentId: string;
  priorityOrder: number;
  jurisdictionRuleNote: string;
}

export interface MaduraiLocality {
  id: string;
  localityNameEn: string;
  localityNameTa: string;
  zoneName: string;
  wardNumber: number | null;
  postalCode: string | null;
  centerLat: number;
  centerLng: number;
  primaryDepartmentId: string;
  verificationSource: VerificationSource;
}

export interface CapturedPhotoEvidence {
  id: string;
  uri: string;
  capturedAtIso: string;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  localityName: string;
  captureSource: 'camera_live_gps' | 'gallery_with_location';
  stampLabel: string;
}

export interface OfficialSubmissionReference {
  id: string;
  departmentId: string;
  referenceNumber: string;
  submissionChannel: SubmissionMode;
  submittedAt: string;
  receiptNote: string | null;
  verificationSource: 'user_reported' | 'admin_verified' | 'authorized_api';
}

export interface CivicStatusEvent {
  id: string;
  status: ComplaintStatus;
  note: string;
  verificationSource: VerificationSource;
  createdAt: string;
}

export interface ComplaintRecord {
  id: string;
  trackingCode: string;
  userId: string;
  categoryId: string;
  subcategoryId: string;
  routedDepartmentId: string;
  escalationDepartmentId: string | null;
  title: string;
  description: string;
  language: LanguageCode;
  severity: SeverityLevel;
  localityId: string | null;
  localityName: string;
  landmark: string;
  wardNumber: number | null;
  exactLatitude: number | null;
  exactLongitude: number | null;
  publicLatitude: number | null;
  publicLongitude: number | null;
  photoUris: string[];
  geoPhotos?: CapturedPhotoEvidence[];
  status: ComplaintStatus;
  verificationSource: VerificationSource;
  isPublicMapVisible: boolean;
  isSample: boolean;
  createdAt: string;
  updatedAt: string;
  officialReferences: OfficialSubmissionReference[];
  timeline: CivicStatusEvent[];
}

export interface OfflineDraft {
  localDraftId: string;
  categoryId: string;
  subcategoryId: string;
  title: string;
  description: string;
  localityId: string | null;
  localityName: string;
  landmark: string;
  severity: SeverityLevel;
  exactLatitude: number | null;
  exactLongitude: number | null;
  photoUris: string[];
  isPublicMapVisible: boolean;
  updatedAt: string;
  syncStatus: 'local_only' | 'pending_sync' | 'sync_error';
}

export interface CitizenNotification {
  id: string;
  titleEn: string;
  titleTa: string;
  bodyEn: string;
  bodyTa: string;
  relatedComplaintId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface RoutingResult {
  primaryDepartment: VerifiedDepartment;
  escalationDepartment: VerifiedDepartment | null;
  matchedRule: DepartmentMapping | null;
  usedHighwayOverride: boolean;
  formattedSummaryEn: string;
  formattedSummaryTa: string;
}
