import type { ComplaintRecord } from '../types/domain.ts';
import { getMaduraiZoneByWard } from './wardDirectory.ts';

export interface ZoneHeatmapEntry {
  zoneNumber: number;
  zoneNameEn: string;
  totalIssues: number;
  openIssues: number;
  resolvedIssues: number;
}

export function buildZoneHeatmapSummary(
  records: ComplaintRecord[],
  includeSample = false,
): ZoneHeatmapEntry[] {
  const source = includeSample ? records : records.filter((r) => !r.isSample);
  const byZone = new Map<number, ZoneHeatmapEntry>();

  for (const item of source) {
    if (!item.wardNumber || item.wardNumber < 1 || item.wardNumber > 100) continue;
    const zone = getMaduraiZoneByWard(item.wardNumber);
    const existing = byZone.get(zone.zoneNumber) ?? {
      zoneNumber: zone.zoneNumber,
      zoneNameEn: zone.zoneNameEn,
      totalIssues: 0,
      openIssues: 0,
      resolvedIssues: 0,
    };
    existing.totalIssues += 1;
    if (item.status === 'resolved_verified') existing.resolvedIssues += 1;
    else existing.openIssues += 1;
    byZone.set(zone.zoneNumber, existing);
  }

  return Array.from(byZone.values()).sort((a, b) => b.openIssues - a.openIssues || a.zoneNumber - b.zoneNumber);
}
