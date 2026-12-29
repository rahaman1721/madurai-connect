export interface VerifiedWardRow {
  localityNameEn: string;
  wardNumber: number;
  zoneName: string;
  postalCode: string | null;
}

export interface WardImportResult {
  imported: VerifiedWardRow[];
  rejectedRows: Array<{ line: number; reason: string }>;
}

/**
 * Parses admin-supplied official Madurai Corporation open-data ward mappings safely
 * without fabricating unverified ward numbers.
 */
export function parseVerifiedWardCsv(csvText: string): WardImportResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) {
    return { imported: [], rejectedRows: [{ line: 1, reason: 'Empty CSV input.' }] };
  }

  const headerCols = lines[0]!.toLowerCase().split(',').map((h) => h.trim());
  const locIdx = headerCols.indexOf('locality_name_en');
  const wardIdx = headerCols.indexOf('ward_number');
  const zoneIdx = headerCols.indexOf('zone_name');
  const pinIdx = headerCols.indexOf('postal_code');

  if (locIdx === -1 || wardIdx === -1) {
    return {
      imported: [],
      rejectedRows: [{ line: 1, reason: 'CSV must include locality_name_en and ward_number headers.' }],
    };
  }

  const imported: VerifiedWardRow[] = [];
  const rejectedRows: Array<{ line: number; reason: string }> = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i]!.split(',').map((c) => c.trim());
    const localityNameEn = cols[locIdx] ?? '';
    const wardNumRaw = cols[wardIdx] ?? '';
    const wardNumber = Number.parseInt(wardNumRaw, 10);
    const zoneName = zoneIdx !== -1 && cols[zoneIdx] ? cols[zoneIdx]! : 'Madurai Corporation';
    const postalRaw = pinIdx !== -1 && cols[pinIdx] ? cols[pinIdx]! : null;

    if (localityNameEn.length < 2) {
      rejectedRows.push({ line: i + 1, reason: 'Missing locality_name_en.' });
      continue;
    }
    if (!Number.isInteger(wardNumber) || wardNumber < 1 || wardNumber > 100 || String(wardNumber) !== wardNumRaw) {
      rejectedRows.push({ line: i + 1, reason: `Invalid Madurai ward number "${wardNumRaw}" (must be 1–100).` });
      continue;
    }
    if (postalRaw && !/^625\d{3}$/.test(postalRaw)) {
      rejectedRows.push({ line: i + 1, reason: `Invalid Madurai PIN code "${postalRaw}".` });
      continue;
    }

    imported.push({
      localityNameEn,
      wardNumber,
      zoneName,
      postalCode: postalRaw,
    });
  }

  return { imported, rejectedRows };
}
