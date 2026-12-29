import type { ComplaintRecord } from '../types/domain.ts';

function haversineMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function tokenSet(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9\u0B80-\u0BFF]+/)
      .filter((t) => t.length >= 3),
  );
}

export interface GeoDuplicateMatch {
  complaint: ComplaintRecord;
  distanceMeters: number | null;
  combinedScore: number;
}

export function findGeoDuplicateMatches(
  input: { categoryId: string; title: string; description: string; latitude: number | null; longitude: number | null },
  existing: ComplaintRecord[],
): GeoDuplicateMatch[] {
  const baseTokens = tokenSet(`${input.title} ${input.description}`);
  if (baseTokens.size === 0) return [];

  return existing
    .filter((c) => c.categoryId === input.categoryId && c.status !== 'resolved_verified')
    .map((c) => {
      const otherTokens = tokenSet(`${c.title} ${c.description}`);
      let overlap = 0;
      for (const tok of baseTokens) {
        if (otherTokens.has(tok)) overlap += 1;
      }
      const jaccard = overlap / Math.max(1, new Set([...baseTokens, ...otherTokens]).size);
      const lat = c.publicLatitude ?? c.exactLatitude;
      const lon = c.publicLongitude ?? c.exactLongitude;
      const dist =
        input.latitude !== null && input.longitude !== null && lat !== null && lon !== null
          ? Math.round(haversineMeters(input.latitude, input.longitude, lat, lon))
          : null;
      const proximityBoost = dist !== null && dist <= 400 ? 0.35 : 0;
      return {
        complaint: c,
        distanceMeters: dist,
        combinedScore: Number((jaccard + proximityBoost).toFixed(2)),
      };
    })
    .filter((m) => m.combinedScore >= 0.4)
    .sort((a, b) => b.combinedScore - a.combinedScore);
}
