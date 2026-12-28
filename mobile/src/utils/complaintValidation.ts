import { z } from 'zod';
import { CIVIC_CATEGORIES, CIVIC_SUBCATEGORIES } from '../data/verifiedMaduraiData.ts';
import type { ComplaintStatus, SeverityLevel } from '../types/domain.ts';

const BLOCKED_PRIVATE_SERVICE_TERMS = [
  'ac repair',
  'air conditioner',
  'ac mechanic',
  'home electrician',
  'house plumber',
  'fridge repair',
  'washing machine',
  'tv repair',
  'carpenter',
  'pest control home',
  'book technician',
  'urban company',
];

const SEVERITY_VALUES = ['low', 'medium', 'high', 'emergency'] as const satisfies readonly SeverityLevel[];

export function containsNonCivicServiceRequest(text: string): boolean {
  const normalized = text.toLowerCase();
  return BLOCKED_PRIVATE_SERVICE_TERMS.some((term) => normalized.includes(term));
}

export const ComplaintInputSchema = z
  .object({
    categoryId: z
      .string()
      .refine((id) => CIVIC_CATEGORIES.some((c) => c.id === id && c.isActive), {
        message: 'Invalid civic category selected.',
      }),
    subcategoryId: z
      .string()
      .refine((id) => CIVIC_SUBCATEGORIES.some((s) => s.id === id), {
        message: 'Invalid civic subcategory selected.',
      }),
    title: z
      .string()
      .trim()
      .min(5, 'Title must be at least 5 characters.')
      .max(140, 'Title must be 140 characters or fewer.'),
    description: z
      .string()
      .trim()
      .min(20, 'Please provide at least 20 characters explaining the civic issue.')
      .max(1200, 'Description must be 1200 characters or fewer.'),
    localityName: z.string().trim().min(2, 'Select or enter a Madurai locality.'),
    landmark: z.string().trim().max(120).optional().default(''),
    severity: z.enum(SEVERITY_VALUES),
    isPublicMapVisible: z.boolean().default(true),
    highwayOverride: z.boolean().optional().default(false),
  })
  .superRefine((val, ctx) => {
    const sub = CIVIC_SUBCATEGORIES.find((s) => s.id === val.subcategoryId);
    if (sub && sub.categoryId !== val.categoryId) {
      ctx.addIssue({
        code: 'custom',
        path: ['subcategoryId'],
        message: 'Selected subcategory does not belong to the chosen civic category.',
      });
    }
    if (containsNonCivicServiceRequest(`${val.title} ${val.description}`)) {
      ctx.addIssue({
        code: 'custom',
        path: ['description'],
        message: 'Madurai Connect supports public civic issues only — private home/AC repair requests are blocked.',
      });
    }
  });

export type ValidatedComplaintInput = z.infer<typeof ComplaintInputSchema>;

const ALLOWED_STATUS_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  draft: ['ready_for_official_submission'],
  ready_for_official_submission: ['official_channel_opened', 'submitted_user_confirmed', 'acknowledged_verified', 'resolved_verified'],
  official_channel_opened: ['submitted_user_confirmed', 'acknowledged_verified', 'resolved_verified'],
  submitted_user_confirmed: ['acknowledged_verified', 'in_progress_verified', 'resolved_verified', 'reopened'],
  acknowledged_verified: ['in_progress_verified', 'resolved_verified', 'reopened'],
  in_progress_verified: ['resolved_verified', 'reopened'],
  resolved_verified: ['reopened'],
  reopened: ['official_channel_opened', 'submitted_user_confirmed', 'acknowledged_verified', 'in_progress_verified', 'resolved_verified'],
};

export function canTransitionStatus(from: ComplaintStatus, to: ComplaintStatus): boolean {
  if (from === to) return true;
  return ALLOWED_STATUS_TRANSITIONS[from].includes(to);
}

export function validateOfficialReferenceNumber(refNumber: string): boolean {
  const cleaned = refNumber.trim();
  return cleaned.length >= 4 && cleaned.length <= 64 && /^[a-zA-Z0-9\-\/_]+$/.test(cleaned);
}

/**
 * Validates Indian 10-digit mobile numbers (+91[6-9]XXXXXXXXX) and blocks obvious fake patterns
 * (e.g., 9999999999, 9876543210, all-same digits).
 */
export function normalizeAndValidateIndianMobile(raw: string): {
  valid: boolean;
  e164: string | null;
  masked: string | null;
  error?: string;
} {
  const digits = raw.replace(/\D/g, '');
  const local10 = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;

  if (!/^[6-9]\d{9}$/.test(local10)) {
    return { valid: false, e164: null, masked: null, error: 'Enter a valid 10-digit Indian mobile number starting with 6–9.' };
  }
  if (/^(\d)\1{9}$/.test(local10) || local10 === '9876543210' || local10 === '1234567890') {
    return { valid: false, e164: null, masked: null, error: 'Dummy or sequential phone numbers are not permitted.' };
  }

  return {
    valid: true,
    e164: `+91${local10}`,
    masked: `+91 ${local10.slice(0, 2)}****${local10.slice(-2)}`,
  };
}
