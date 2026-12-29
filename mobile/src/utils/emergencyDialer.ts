export interface VerifiedHelplineShortcut {
  id: string;
  labelEn: string;
  labelTa: string;
  digits: string;
}

export const ALLOWED_CIVIC_HELPLINES: readonly VerifiedHelplineShortcut[] = [
  { id: 'police', labelEn: 'Emergency 112', labelTa: 'அவசரம் 112', digits: '112' },
  { id: 'cm', labelEn: 'CM Helpline 1100', labelTa: 'CM உதவி 1100', digits: '1100' },
  { id: 'twad', labelEn: 'Water TWAD 1916', labelTa: 'குடிநீர் 1916', digits: '1916' },
  { id: 'eb', labelEn: 'Power Minnagam', labelTa: 'மின்னகம்', digits: '9498794987' },
  { id: 'corp', labelEn: 'Madurai Corp', labelTa: 'மாநகராட்சி', digits: '7871661787' },
];

export function buildVerifiedHelplineTelUri(rawDigits: string): string {
  const clean = rawDigits.replace(/\D/g, '');
  const allowed = ALLOWED_CIVIC_HELPLINES.some((h) => h.digits === clean);
  if (!allowed) {
    throw new Error(`Refusing unverified helpline number "${rawDigits}".`);
  }
  return `tel:${clean}`;
}
