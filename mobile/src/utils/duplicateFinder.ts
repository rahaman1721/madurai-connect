import type { ComplaintRecord } from '../types/domain.ts';

export interface DuplicateCandidate {
  complaint: ComplaintRecord;
  similarityScore: number;
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9\u0B80-\u0BFF]+/)
      .filter((token) => token.length >= 3),
  );
}

export function findPossibleDuplicates(
  params: { categoryId: string; localityName: string; title: string; description: string },
  existingComplaints: ComplaintRecord[],
): DuplicateCandidate[] {
  const inputTokens = tokenize(`${params.title} ${params.description}`);
  if (inputTokens.size === 0) return [];

  const targetLocality = params.localityName.trim().toLowerCase();

  return existingComplaints
    .filter((c) => c.categoryId === params.categoryId)
    .map((c) => {
      const candidateTokens = tokenize(`${c.title} ${c.description}`);
      let overlap = 0;
      for (const token of inputTokens) {
        if (candidateTokens.has(token)) overlap += 1;
      }
      const sameLocalityBonus = c.localityName.trim().toLowerCase() === targetLocality ? 0.35 : 0;
      const jaccard = overlap / Math.max(1, new Set([...inputTokens, ...candidateTokens]).size);
      return {
        complaint: c,
        similarityScore: Number((jaccard + sameLocalityBonus).toFixed(2)),
      };
    })
    .filter((item) => item.similarityScore >= 0.45)
    .sort((a, b) => b.similarityScore - a.similarityScore)
    .slice(0, 3);
}
