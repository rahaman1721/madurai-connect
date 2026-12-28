import type { CapturedPhotoEvidence } from '../types/domain.ts';

/**
 * Formats an authentic GPS-camera overlay stamp for a captured civic evidence photo.
 * Exact capture coordinates stay visible only on the citizen's evidence stamp & private report,
 * while public Civic Map pins remain snapped to ~330m via privacyGeo.ts.
 */
export function buildGeoPhotoEvidence(params: {
  uri: string;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  localityName: string;
  captureSource: 'camera_live_gps' | 'gallery_with_location';
  capturedAt?: Date;
}): CapturedPhotoEvidence {
  const dt = params.capturedAt ?? new Date();
  const datePart = dt.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  const coordPart =
    params.latitude !== null && params.longitude !== null
      ? `${params.latitude.toFixed(5)}°N, ${params.longitude.toFixed(5)}°E${
          params.accuracyMeters ? ` (±${params.accuracyMeters}m)` : ''
        }`
      : 'GPS Unresolved (Locality Tagged)';

  return {
    id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    uri: params.uri,
    capturedAtIso: dt.toISOString(),
    latitude: params.latitude,
    longitude: params.longitude,
    accuracyMeters: params.accuracyMeters,
    localityName: params.localityName,
    captureSource: params.captureSource,
    stampLabel: `${params.localityName}, Madurai • ${coordPart} • ${datePart}`,
  };
}
