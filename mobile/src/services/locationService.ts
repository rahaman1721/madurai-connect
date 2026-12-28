import * as Location from 'expo-location';
import { MADURAI_LOCALITIES } from '../data/verifiedMaduraiData.ts';
import type { MaduraiLocality } from '../types/domain.ts';
import { haversineDistanceKm, isWithinMaduraiDistrictBounds } from '../utils/privacyGeo.ts';

export function findNearestMaduraiLocality(latitude: number, longitude: number): MaduraiLocality {
  let nearest = MADURAI_LOCALITIES[0]!;
  let minKm = Number.POSITIVE_INFINITY;

  for (const loc of MADURAI_LOCALITIES) {
    const km = haversineDistanceKm({ latitude, longitude }, { latitude: loc.centerLat, longitude: loc.centerLng });
    if (km < minKm) {
      minKm = km;
      nearest = loc;
    }
  }
  return nearest;
}

export async function requestOptionalCivicLocation(): Promise<{
  granted: boolean;
  latitude: number | null;
  longitude: number | null;
  nearestLocality: MaduraiLocality | null;
  outsideMaduraiWarning: boolean;
}> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    return {
      granted: false,
      latitude: null,
      longitude: null,
      nearestLocality: null,
      outsideMaduraiWarning: false,
    };
  }

  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  const { latitude, longitude } = position.coords;
  return {
    granted: true,
    latitude,
    longitude,
    nearestLocality: findNearestMaduraiLocality(latitude, longitude),
    outsideMaduraiWarning: !isWithinMaduraiDistrictBounds(latitude, longitude),
  };
}
