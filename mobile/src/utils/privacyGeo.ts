const PUBLIC_GRID_DEGREES = 0.003; // ~330m neighborhood grid radius

export interface Coordinates {
  latitude: number;
  longitude: number;
}

/**
 * Matches PostgreSQL `prepare_complaint_geo()` rounding so public map pins never expose exact residential addresses.
 */
export function snapCoordinatesForPublicMap(
  latitude: number | null,
  longitude: number | null,
): Coordinates | null {
  if (latitude === null || longitude === null || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null;
  }
  const snappedLat = Number((Math.round(latitude / PUBLIC_GRID_DEGREES) * PUBLIC_GRID_DEGREES).toFixed(4));
  const snappedLng = Number((Math.round(longitude / PUBLIC_GRID_DEGREES) * PUBLIC_GRID_DEGREES).toFixed(4));
  return { latitude: snappedLat, longitude: snappedLng };
}

export function isWithinMaduraiDistrictBounds(latitude: number, longitude: number): boolean {
  return latitude >= 9.65 && latitude <= 10.25 && longitude >= 77.75 && longitude <= 78.45;
}

export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = sinLat * sinLat + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * sinLon * sinLon;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function buildPublicMapUrl(latitude: number, longitude: number): string {
  return `https://www.openstreetmap.org/?mlat=${latitude.toFixed(4)}&mlon=${longitude.toFixed(4)}#map=16/${latitude.toFixed(4)}/${longitude.toFixed(4)}`;
}

export function findNearbyReferenceAreas<
  T extends { id: string; centerLat: number; centerLng: number },
>(latitude: number, longitude: number, areas: T[], limit = 3): Array<{ area: T; distanceKm: number }> {
  return areas
    .map((area) => ({
      area,
      distanceKm: Number(
        haversineDistanceKm({ latitude, longitude }, { latitude: area.centerLat, longitude: area.centerLng }).toFixed(2),
      ),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

export function filterIssuesWithinRadiusKm<
  T extends { publicLatitude: number | null; publicLongitude: number | null },
>(
  userLatitude: number,
  userLongitude: number,
  issues: T[],
  radiusKm = 2,
): Array<{ item: T; distanceKm: number }> {
  return issues
    .map((item) => {
      if (item.publicLatitude === null || item.publicLongitude === null) {
        return null;
      }
      const distanceKm = Number(
        haversineDistanceKm(
          { latitude: userLatitude, longitude: userLongitude },
          { latitude: item.publicLatitude, longitude: item.publicLongitude },
        ).toFixed(2),
      );
      if (distanceKm > radiusKm) {
        return null;
      }
      return { item, distanceKm };
    })
    .filter((entry): entry is { item: T; distanceKm: number } => entry !== null)
    .sort((a, b) => a.distanceKm - b.distanceKm);
}
