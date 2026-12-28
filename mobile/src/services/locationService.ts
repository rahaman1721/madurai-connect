import { Platform } from 'react-native';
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

function getBrowserGeolocation(): Promise<{ latitude: number; longitude: number; accuracy: number | null } | null> {
  return new Promise((resolve) => {
    const nav = (globalThis as { navigator?: { geolocation?: { getCurrentPosition: Function } } }).navigator;
    if (!nav?.geolocation) {
      resolve(null);
      return;
    }
    nav.geolocation.getCurrentPosition(
      (pos: { coords: { latitude: number; longitude: number; accuracy?: number } }) => {
        resolve({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: typeof pos.coords.accuracy === 'number' ? Math.round(pos.coords.accuracy) : null,
        });
      },
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
    );
  });
}

export async function requestOptionalCivicLocation(): Promise<{
  granted: boolean;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  nearestLocality: MaduraiLocality | null;
  outsideMaduraiWarning: boolean;
}> {
  if (Platform.OS === 'web') {
    const webCoords = await getBrowserGeolocation();
    if (!webCoords) {
      return {
        granted: false,
        latitude: null,
        longitude: null,
        accuracyMeters: null,
        nearestLocality: null,
        outsideMaduraiWarning: false,
      };
    }
    return {
      granted: true,
      latitude: webCoords.latitude,
      longitude: webCoords.longitude,
      accuracyMeters: webCoords.accuracy,
      nearestLocality: findNearestMaduraiLocality(webCoords.latitude, webCoords.longitude),
      outsideMaduraiWarning: !isWithinMaduraiDistrictBounds(webCoords.latitude, webCoords.longitude),
    };
  }

  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    return {
      granted: false,
      latitude: null,
      longitude: null,
      accuracyMeters: null,
      nearestLocality: null,
      outsideMaduraiWarning: false,
    };
  }

  const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
  const { latitude, longitude, accuracy } = position.coords;
  return {
    granted: true,
    latitude,
    longitude,
    accuracyMeters: typeof accuracy === 'number' ? Math.round(accuracy) : null,
    nearestLocality: findNearestMaduraiLocality(latitude, longitude),
    outsideMaduraiWarning: !isWithinMaduraiDistrictBounds(latitude, longitude),
  };
}

/**
 * Watches live user movement so the 2 km circular Civic Map boundary dynamically tracks the user.
 */
export function startLiveLocationWatcher(
  onUpdate: (coords: {
    latitude: number;
    longitude: number;
    accuracyMeters: number | null;
    nearestLocality: MaduraiLocality;
  }) => void,
): () => void {
  if (Platform.OS === 'web') {
    const nav = (globalThis as {
      navigator?: {
        geolocation?: {
          watchPosition: (
            cb: (pos: { coords: { latitude: number; longitude: number; accuracy?: number } }) => void,
            err?: () => void,
            opts?: { enableHighAccuracy?: boolean; maximumAge?: number },
          ) => number;
          clearWatch: (id: number) => void;
        };
      };
    }).navigator;

    if (!nav?.geolocation?.watchPosition) {
      return () => {};
    }

    const watchId = nav.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        onUpdate({
          latitude,
          longitude,
          accuracyMeters: typeof accuracy === 'number' ? Math.round(accuracy) : null,
          nearestLocality: findNearestMaduraiLocality(latitude, longitude),
        });
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 0 },
    );

    return () => {
      nav.geolocation?.clearWatch(watchId);
    };
  }

  let removed = false;
  let subscription: { remove: () => void } | null = null;

  Location.requestForegroundPermissionsAsync()
    .then(({ status }) => {
      if (status !== 'granted' || removed) return null;
      return Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 25,
          timeInterval: 3000,
        },
        (pos) => {
          const { latitude, longitude, accuracy } = pos.coords;
          onUpdate({
            latitude,
            longitude,
            accuracyMeters: typeof accuracy === 'number' ? Math.round(accuracy) : null,
            nearestLocality: findNearestMaduraiLocality(latitude, longitude),
          });
        },
      );
    })
    .then((sub) => {
      if (!sub) return;
      if (removed) {
        sub.remove();
      } else {
        subscription = sub;
      }
    })
    .catch(() => {});

  return () => {
    removed = true;
    subscription?.remove();
  };
}
