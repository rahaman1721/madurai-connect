const ALLOWED_DATA_MIME = /^data:image\/(jpeg|jpg|png|webp);base64,/i;

export interface PhotoUriValidation {
  valid: boolean;
  reason: string;
}

export function validateCivicPhotoUri(rawUri: string): PhotoUriValidation {
  const uri = rawUri.trim();
  if (!uri) {
    return { valid: false, reason: 'Photo URI cannot be empty.' };
  }
  const lower = uri.toLowerCase();
  if (lower.startsWith('javascript:') || lower.includes('image/svg+xml')) {
    return { valid: false, reason: 'Executable or SVG image payloads are blocked.' };
  }
  if (lower.startsWith('file://') || lower.startsWith('https://') || ALLOWED_DATA_MIME.test(uri)) {
    return { valid: true, reason: 'Verified local/HTTPS/raster civic photo URI.' };
  }
  return { valid: false, reason: 'Unsupported URI scheme; expected file://, https://, JPEG, PNG, or WEBP.' };
}
