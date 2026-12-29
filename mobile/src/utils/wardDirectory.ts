export interface MaduraiZoneInfo {
  zoneNumber: 1 | 2 | 3 | 4 | 5;
  zoneNameEn: string;
  zoneNameTa: string;
  wardRange: [number, number];
  hubLocality: string;
}

export const MADURAI_CORPORATION_ZONES: readonly MaduraiZoneInfo[] = [
  { zoneNumber: 1, zoneNameEn: 'Zone 1 — East (Arignar Anna)', zoneNameTa: 'மண்டலம் 1 — கிழக்கு', wardRange: [1, 20], hubLocality: 'Anna Nagar / K.K. Nagar' },
  { zoneNumber: 2, zoneNameEn: 'Zone 2 — North (Tallakulam)', zoneNameTa: 'மண்டலம் 2 — வடக்கு', wardRange: [21, 40], hubLocality: 'Tallakulam / Goripalayam' },
  { zoneNumber: 3, zoneNameEn: 'Zone 3 — Central (Meenakshi)', zoneNameTa: 'மண்டலம் 3 — மத்தியம்', wardRange: [41, 60], hubLocality: 'Periyar / Town Hall' },
  { zoneNumber: 4, zoneNameEn: 'Zone 4 — South (Thiruparankundram)', zoneNameTa: 'மண்டலம் 4 — தெற்கு', wardRange: [61, 80], hubLocality: 'Palanganatham / Thiruparankundram' },
  { zoneNumber: 5, zoneNameEn: 'Zone 5 — West (Arapalayam)', zoneNameTa: 'மண்டலம் 5 — மேற்கு', wardRange: [81, 100], hubLocality: 'Kalavasal / Arapalayam' },
];

export function getMaduraiZoneByWard(wardNumber: number): MaduraiZoneInfo {
  if (!Number.isInteger(wardNumber) || wardNumber < 1 || wardNumber > 100) {
    throw new Error(`Madurai Corporation ward number must be between 1 and 100 (got ${wardNumber}).`);
  }
  const zone = MADURAI_CORPORATION_ZONES.find(
    (z) => wardNumber >= z.wardRange[0] && wardNumber <= z.wardRange[1],
  );
  if (!zone) throw new Error(`No zone mapped for ward ${wardNumber}.`);
  return zone;
}
