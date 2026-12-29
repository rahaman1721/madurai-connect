import type { ComplaintRecord } from '../types/domain.ts';

const TANG_SYNONYMS: Record<string, string[]> = {
  thanthi: ['wire', 'cable', 'electric', 'junction', 'கம்பி', 'மின்', 'மின்சாரம்'],
  thanni: ['water', 'drinking', 'pipe', 'குடிநீர்', 'தண்ணீர்'],
  road: ['pothole', 'asphalt', 'footpath', 'சாலை', 'குழி'],
  saakkadai: ['drain', 'sewage', 'manhole', 'சாக்கடை', 'கழிவுநீர்'],
  kuppai: ['garbage', 'trash', 'waste', 'bin', 'குப்பை'],
  vilakku: ['streetlight', 'lamp', 'dark', 'தெருவிளக்கு'],
};

/**
 * Expands bilingual English, Tamil, and Tanglish queries across civic complaint titles,
 * descriptions, localities, and landmarks.
 */
export function filterComplaintsByBilingualQuery(
  records: ComplaintRecord[],
  rawQuery: string,
): ComplaintRecord[] {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return records;

  const queryWords = q.split(/\s+/).filter(Boolean);
  const expandedTerms = new Set<string>(queryWords);
  for (const word of queryWords) {
    for (const [key, aliases] of Object.entries(TANG_SYNONYMS)) {
      if (word.includes(key) || aliases.some((a) => a === word)) {
        expandedTerms.add(key);
        aliases.forEach((a) => expandedTerms.add(a));
      }
    }
  }

  return records.filter((item) => {
    const haystack = `${item.trackingCode} ${item.title} ${item.description} ${item.localityName} ${item.landmark}`.toLowerCase();
    return Array.from(expandedTerms).some((term) => haystack.includes(term));
  });
}
