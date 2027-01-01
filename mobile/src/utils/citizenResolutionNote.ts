export interface ResolutionNoteValidation {
  valid: boolean;
  sanitizedNote: string;
  reason: string;
}

/**
 * Validates and scrubs citizen-submitted issue resolution confirmation notes
 * so public civic timelines never accidentally expose Aadhaar or mobile digits.
 */
export function sanitizeCitizenResolutionNote(rawNote: string): ResolutionNoteValidation {
  const collapsed = rawNote.trim().replace(/\s+/g, ' ');
  if (collapsed.length < 8) {
    return {
      valid: false,
      sanitizedNote: collapsed,
      reason: 'Resolution confirmation note must be at least 8 characters.',
    };
  }

  const redacted = collapsed
    .replace(/\b(?:\+?91[-\s]?)?[6-9]\d{9}\b/g, '+91-XXXXXX[redacted]')
    .replace(/\b\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, 'XXXX-XXXX-[redacted]')
    .slice(0, 280);

  return {
    valid: true,
    sanitizedNote: redacted,
    reason: 'Valid sanitized citizen closure note.',
  };
}
