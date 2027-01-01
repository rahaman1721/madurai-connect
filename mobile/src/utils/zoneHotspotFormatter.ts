import { buildZoneHeatmapSummary, type ZoneHeatmapEntry } from './wardHeatmapStats.ts';
import type { ComplaintRecord } from '../types/domain.ts';

export type ZoneSeverityLevel = 'CRITICAL' | 'ELEVATED' | 'NORMAL';

export interface FormattedZoneHotspot extends ZoneHeatmapEntry {
  resolutionRatePct: number;
  severity: ZoneSeverityLevel;
  headlineEn: string;
  headlineTa: string;
}

/**
 * Computes resolution ratios, severity tiers, and bilingual Madurai zone hotspot headlines.
 */
export function formatZoneHotspots(records: ComplaintRecord[], includeSample = false): FormattedZoneHotspot[] {
  const entries = buildZoneHeatmapSummary(records, includeSample);
  return entries.map((entry) => {
    const resolutionRatePct =
      entry.totalIssues > 0 ? Math.round((entry.resolvedIssues / entry.totalIssues) * 100) : 100;
    let severity: ZoneSeverityLevel = 'NORMAL';
    if (entry.openIssues >= 5) severity = 'CRITICAL';
    else if (entry.openIssues >= 2) severity = 'ELEVATED';

    return {
      ...entry,
      resolutionRatePct,
      severity,
      headlineEn: `Zone ${entry.zoneNumber} (${entry.zoneNameEn}): ${entry.openIssues} open / ${entry.totalIssues} total (${resolutionRatePct}% resolved)`,
      headlineTa: `மண்டலம் ${entry.zoneNumber} (${entry.zoneNameEn}): ${entry.openIssues} நிலுவை / ${entry.totalIssues} மொத்தம் (${resolutionRatePct}% தீர்வு)`,
    };
  });
}
