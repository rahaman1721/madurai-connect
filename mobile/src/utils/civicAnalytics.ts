import type { CivicCategory, ComplaintRecord } from '../types/domain.ts';

export interface CategoryBreakdownItem {
  categoryId: string;
  labelEn: string;
  labelTa: string;
  count: number;
  resolvedCount: number;
  percentage: number;
}

export interface CivicAnalyticsSummary {
  totalTracked: number;
  userConfirmedCount: number;
  officialVerifiedCount: number;
  resolvedCount: number;
  resolutionRatePct: number;
  categoryBreakdown: CategoryBreakdownItem[];
  topLocalities: Array<{ localityName: string; count: number }>;
  includesSampleRecords: boolean;
}

export function computeCivicAnalytics(
  records: ComplaintRecord[],
  categories: CivicCategory[],
  includeSamples = false,
): CivicAnalyticsSummary {
  const dataset = includeSamples ? records : records.filter((r) => !r.isSample);
  const includesSampleRecords = includeSamples && records.some((r) => r.isSample);

  const totalTracked = dataset.length;
  const userConfirmedCount = dataset.filter((r) => r.verificationSource === 'user_reported').length;
  const officialVerifiedCount = dataset.filter(
    (r) => r.verificationSource === 'admin_verified' || r.verificationSource === 'authorized_api',
  ).length;
  const resolvedCount = dataset.filter((r) => r.status === 'resolved_verified').length;
  const resolutionRatePct = totalTracked === 0 ? 0 : Math.round((resolvedCount / totalTracked) * 100);

  const catCounts = new Map<string, { count: number; resolved: number }>();
  const locCounts = new Map<string, number>();

  for (const r of dataset) {
    const entry = catCounts.get(r.categoryId) ?? { count: 0, resolved: 0 };
    entry.count += 1;
    if (r.status === 'resolved_verified') entry.resolved += 1;
    catCounts.set(r.categoryId, entry);

    locCounts.set(r.localityName, (locCounts.get(r.localityName) ?? 0) + 1);
  }

  const categoryBreakdown: CategoryBreakdownItem[] = categories
    .map((cat) => {
      const counts = catCounts.get(cat.id) ?? { count: 0, resolved: 0 };
      return {
        categoryId: cat.id,
        labelEn: cat.nameEn,
        labelTa: cat.nameTa,
        count: counts.count,
        resolvedCount: counts.resolved,
        percentage: totalTracked === 0 ? 0 : Math.round((counts.count / totalTracked) * 100),
      };
    })
    .sort((a, b) => b.count - a.count);

  const topLocalities = Array.from(locCounts.entries())
    .map(([localityName, count]) => ({ localityName, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  return {
    totalTracked,
    userConfirmedCount,
    officialVerifiedCount,
    resolvedCount,
    resolutionRatePct,
    categoryBreakdown,
    topLocalities,
    includesSampleRecords,
  };
}

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, ' ').trim();
  // Prevent CSV spreadsheet formula injection (=, +, -, @)
  const formulaSafe = /^[=+\-@]/.test(normalized) ? `'${normalized}` : normalized;
  return `"${formulaSafe.replace(/"/g, '""')}"`;
}

export function buildSanitizedCivicCsv(records: ComplaintRecord[]): string {
  const header = [
    'TrackingCode',
    'Category',
    'Subcategory',
    'Locality',
    'Landmark',
    'RoutedDepartment',
    'Status',
    'VerificationSource',
    'IsSample',
    'CreatedAt',
    'Title',
  ].join(',');

  const rows = records.map((r) =>
    [
      escapeCsvCell(r.trackingCode),
      escapeCsvCell(r.categoryId),
      escapeCsvCell(r.subcategoryId),
      escapeCsvCell(r.localityName),
      escapeCsvCell(r.landmark || ''),
      escapeCsvCell(r.routedDepartmentId),
      escapeCsvCell(r.status),
      escapeCsvCell(r.verificationSource),
      escapeCsvCell(r.isSample ? 'true' : 'false'),
      escapeCsvCell(r.createdAt),
      escapeCsvCell(r.title),
    ].join(','),
  );

  return [header, ...rows].join('\n');
}
