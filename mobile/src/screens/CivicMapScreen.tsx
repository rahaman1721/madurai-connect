import React, { useEffect, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Camera, Compass, LocateFixed, MapPin, ShieldCheck } from 'lucide-react-native';
import { CIVIC_CATEGORIES, MADURAI_LOCALITIES } from '../data/verifiedMaduraiData.ts';
import { getStrings } from '../localization/index.ts';
import { requestOptionalCivicLocation, startLiveLocationWatcher } from '../services/locationService.ts';
import { isSupabaseConfigured } from '../services/supabaseClient.ts';
import { useAppStore } from '../store/useAppStore.ts';
import type { ThemePalette } from '../theme/tokens.ts';
import { RADIUS, SPACING } from '../theme/tokens.ts';
import type { ComplaintRecord } from '../types/domain.ts';
import { filterIssuesWithinRadiusKm, isWithinMaduraiDistrictBounds } from '../utils/privacyGeo.ts';
import { CivicButton, CivicCard, IndependenceBanner, StatusChip } from '../components/ui/CivicUI.tsx';
import { IssueDetailModal } from './IssueDetailModal.tsx';

const RADAR_SIZE = 240;
const RADAR_RADIUS_PX = RADAR_SIZE / 2;

export function CivicMapScreen({ theme }: { theme: ThemePalette }) {
  const language = useAppStore((s) => s.language);
  const complaints = useAppStore((s) => s.complaints);
  const userLocation = useAppStore((s) => s.userLocation);
  const setUserLocation = useAppStore((s) => s.setUserLocation);
  const t = getStrings(language);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [radiusKm, setRadiusKm] = useState<2 | 5 | 25>(2);
  const [selectedIssue, setSelectedIssue] = useState<ComplaintRecord | null>(null);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const liveConnected = isSupabaseConfigured();

  // Auto-request immediate live GPS + attach continuous watcher so the 2 km circle moves dynamically in real time.
  // Rejects low-accuracy IP geolocation far outside Madurai bounds so the Madurai Civic Map remains usable.
  useEffect(() => {
    let active = true;
    const isUsableCoords = (lat: number, lng: number, acc?: number | null) =>
      isWithinMaduraiDistrictBounds(lat, lng) && (!acc || acc <= 5000);

    requestOptionalCivicLocation().then((res) => {
      if (!active) return;
      if (
        res.granted &&
        res.latitude !== null &&
        res.longitude !== null &&
        res.nearestLocality &&
        isUsableCoords(res.latitude, res.longitude, res.accuracyMeters)
      ) {
        setUserLocation({
          latitude: res.latitude,
          longitude: res.longitude,
          accuracyMeters: res.accuracyMeters,
          localityId: res.nearestLocality.id,
          localityName: res.nearestLocality.localityNameEn,
          isGpsLive: true,
        });
        setLocationNotice(null);
      }
    });

    const stopWatch = startLiveLocationWatcher(({ latitude, longitude, accuracyMeters, nearestLocality }) => {
      if (!isUsableCoords(latitude, longitude, accuracyMeters)) return;
      setUserLocation({
        latitude,
        longitude,
        accuracyMeters,
        localityId: nearestLocality.id,
        localityName: nearestLocality.localityNameEn,
        isGpsLive: true,
      });
    });
    return () => {
      active = false;
      stopWatch();
    };
  }, [setUserLocation]);

  const activeLat = userLocation?.latitude ?? 9.9195;
  const activeLng = userLocation?.longitude ?? 78.1492;

  const filteredByRadius = useMemo(() => {
    const visibleIssues = complaints.filter(
      (c) =>
        c.isPublicMapVisible &&
        c.status !== 'draft' &&
        (selectedCategory === 'all' || c.categoryId === selectedCategory),
    );
    return filterIssuesWithinRadiusKm(activeLat, activeLng, visibleIssues, radiusKm);
  }, [complaints, selectedCategory, activeLat, activeLng, radiusKm]);

  const handleRefreshLiveLocation = async () => {
    const res = await requestOptionalCivicLocation();
    if (!res.granted || res.latitude === null || res.longitude === null || !res.nearestLocality) {
      setLocationNotice(
        language === 'ta'
          ? 'உங்கள் உலாவி / மொபைலில் Location அனுமதியை Enable செய்து மீண்டும் முயற்சிக்கவும்.'
          : 'Please allow Location permission in your device or browser settings to lock onto your exact live GPS coordinates.',
      );
      return;
    }
    setUserLocation({
      latitude: res.latitude,
      longitude: res.longitude,
      accuracyMeters: res.accuracyMeters,
      localityId: res.nearestLocality.id,
      localityName: res.nearestLocality.localityNameEn,
      isGpsLive: true,
    });
    setLocationNotice(
      `Live GPS locked: ${res.latitude.toFixed(5)}, ${res.longitude.toFixed(5)}${res.accuracyMeters ? ` (±${res.accuracyMeters}m)` : ''}`,
    );
  };

  // Convert delta lat/lng relative to active center into normalized coordinates inside the 2 km radar circle
  const plottedPins = useMemo(() => {
    const kmPerDegLat = 110.574;
    const kmPerDegLng = 111.32 * Math.cos((activeLat * Math.PI) / 180);
    return filteredByRadius.map(({ item, distanceKm }) => {
      const lat = item.publicLatitude ?? activeLat;
      const lng = item.publicLongitude ?? activeLng;
      const dNorthKm = (lat - activeLat) * kmPerDegLat;
      const dEastKm = (lng - activeLng) * kmPerDegLng;
      const scale = (RADAR_RADIUS_PX - 18) / Math.max(radiusKm, 0.5);
      const x = Math.max(10, Math.min(RADAR_SIZE - 22, RADAR_RADIUS_PX + dEastKm * scale - 6));
      const y = Math.max(10, Math.min(RADAR_SIZE - 22, RADAR_RADIUS_PX - dNorthKm * scale - 6));
      return { item, distanceKm, x, y };
    });
  }, [filteredByRadius, activeLat, activeLng, radiusKm]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={styles.container}>
      <Text style={[styles.heading, { color: theme.textPrimary }]}>{t.map.title}</Text>
      <IndependenceBanner text={t.map.privacyNotice} theme={theme} compact />

      <CivicCard theme={theme} style={{ borderColor: theme.primary }}>
        <View style={styles.rowBetween}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
            <LocateFixed size={16} color={theme.teal} />
            <Text style={{ color: theme.textPrimary, fontWeight: '800', fontSize: 13.5 }}>
              {userLocation?.isGpsLive ? 'Live GPS Active' : 'Active Center'}:{' '}
              {userLocation?.localityName ?? 'Anna Nagar'}
            </Text>
          </View>
          <StatusChip
            label={`${radiusKm} km Circle`}
            toneColor={theme.primary}
            bgColor={theme.primarySoft}
          />
        </View>

        <Text style={{ color: theme.textSecondary, fontSize: 11.5, marginTop: 4 }}>
          Live GPS Coordinates: {activeLat.toFixed(5)}, {activeLng.toFixed(5)}
          {userLocation?.accuracyMeters ? ` (±${userLocation.accuracyMeters}m)` : ''} • Moves live with you
        </Text>

        {/* Visual Circular Boundary Radar */}
        <View style={styles.radarWrapper}>
          <View
            style={[
              styles.radarOuterCircle,
              {
                borderColor: theme.teal,
                backgroundColor: theme.tealSoft,
              },
            ]}
          >
            <View style={[styles.radarInnerCircle, { borderColor: theme.border }]} />
            <Text style={[styles.compassLabel, { top: 4, color: theme.textSecondary }]}>N</Text>
            <Text style={[styles.compassLabel, { bottom: 4, color: theme.textSecondary }]}>S</Text>
            <Text style={[styles.compassLabel, { right: 6, top: RADAR_RADIUS_PX - 8, color: theme.textSecondary }]}>E</Text>
            <Text style={[styles.compassLabel, { left: 6, top: RADAR_RADIUS_PX - 8, color: theme.textSecondary }]}>W</Text>

            {/* User Center Position Dot */}
            <View style={[styles.userDotOuter, { backgroundColor: theme.primarySoft, borderColor: theme.primary }]}>
              <View style={[styles.userDotCore, { backgroundColor: theme.primary }]} />
            </View>

            {/* Clickable Civic Issue Pins Inside Circle */}
            {plottedPins.map(({ item, x, y }) => (
              <Pressable
                key={`pin-${item.id}`}
                onPress={() => setSelectedIssue(item)}
                accessibilityLabel={`Map pin for ${item.title}`}
                style={[
                  styles.mapPinDot,
                  {
                    left: x,
                    top: y,
                    backgroundColor: item.isSample ? theme.accentOrange : theme.danger,
                    borderColor: '#FFFFFF',
                  },
                ]}
              />
            ))}
          </View>
          <Text style={{ color: theme.textSecondary, fontSize: 11.5, marginTop: 6, textAlign: 'center' }}>
            Blue center = Your position • Pins inside circle = Issues within {radiusKm} km (tap pin for photos & landmark)
          </Text>
        </View>

        <View style={{ marginTop: 10, gap: 8 }}>
          <CivicButton
            label={language === 'ta' ? 'என் நேரடி GPS இடத்தைப் புதுப்பி' : 'Use My Live GPS Location'}
            onPress={handleRefreshLiveLocation}
            theme={theme}
            variant="secondary"
          />
          {locationNotice && (
            <Text style={{ color: theme.accentOrange, fontSize: 12, fontWeight: '600' }}>{locationNotice}</Text>
          )}
        </View>

        <Text style={{ color: theme.textSecondary, fontSize: 11.5, fontWeight: '700', marginTop: 12, marginBottom: 6 }}>
          Move 2 km Boundary Center (Simulate / Jump Zone):
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.filterRow}>
            {MADURAI_LOCALITIES.map((loc) => {
              const active = userLocation?.localityId === loc.id;
              return (
                <Pressable
                  key={loc.id}
                  onPress={() =>
                    setUserLocation({
                      latitude: loc.centerLat,
                      longitude: loc.centerLng,
                      localityId: loc.id,
                      localityName: loc.localityNameEn,
                      isGpsLive: false,
                    })
                  }
                  style={[
                    styles.zonePill,
                    {
                      borderColor: active ? theme.teal : theme.border,
                      backgroundColor: active ? theme.teal : theme.surfaceElevated,
                    },
                  ]}
                >
                  <Text style={{ color: active ? '#FFFFFF' : theme.textPrimary, fontSize: 11.5, fontWeight: '700' }}>
                    {language === 'ta' ? loc.localityNameTa : loc.localityNameEn}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <View style={[styles.filterRow, { marginTop: 10 }]}>
          {([2, 5, 25] as const).map((km) => (
            <Pressable
              key={km}
              onPress={() => setRadiusKm(km)}
              style={[
                styles.radiusPill,
                {
                  borderColor: radiusKm === km ? theme.primary : theme.border,
                  backgroundColor: radiusKm === km ? theme.primary : theme.surfaceElevated,
                },
              ]}
            >
              <Text style={{ color: radiusKm === km ? '#FFFFFF' : theme.textPrimary, fontWeight: '700', fontSize: 12 }}>
                {km === 25 ? 'All Madurai' : `${km} km Nearby`}
              </Text>
            </Pressable>
          ))}
        </View>
      </CivicCard>

      <CivicCard
        theme={theme}
        style={{
          borderColor: liveConnected ? theme.teal : theme.warning,
          backgroundColor: liveConnected ? theme.tealSoft : theme.accentOrangeSoft,
        }}
      >
        <Text style={{ color: liveConnected ? theme.teal : theme.warning, fontWeight: '700', fontSize: 12.5 }}>
          {liveConnected ? t.map.liveBanner : t.map.sampleBanner}
        </Text>
      </CivicCard>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
        <View style={styles.filterRow}>
          <Pressable
            onPress={() => setSelectedCategory('all')}
            style={[
              styles.filterPill,
              {
                borderColor: selectedCategory === 'all' ? theme.primary : theme.border,
                backgroundColor: selectedCategory === 'all' ? theme.primary : theme.surface,
              },
            ]}
          >
            <Text style={{ color: selectedCategory === 'all' ? '#FFFFFF' : theme.textPrimary, fontWeight: '700', fontSize: 12 }}>
              {t.map.filterAll}
            </Text>
          </Pressable>
          {CIVIC_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategory(cat.id)}
                style={[
                  styles.filterPill,
                  {
                    borderColor: active ? cat.accentColor : theme.border,
                    backgroundColor: active ? cat.accentColor : theme.surface,
                  },
                ]}
              >
                <Text style={{ color: active ? '#FFFFFF' : theme.textPrimary, fontWeight: '700', fontSize: 12 }}>
                  {language === 'ta' ? cat.nameTa : cat.nameEn}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {filteredByRadius.length === 0 ? (
        <CivicCard theme={theme}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Compass size={16} color={theme.primary} />
            <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>
              No civic issues reported within {radiusKm} km of {userLocation?.localityName ?? 'your location'}.
            </Text>
          </View>
          <Text style={{ color: theme.textSecondary, fontSize: 12.5, marginTop: 4 }}>
            Switch to 5 km / All Madurai or tap Report to file a new public issue here.
          </Text>
        </CivicCard>
      ) : (
        filteredByRadius.map(({ item, distanceKm }) => (
          <Pressable
            key={item.id}
            onPress={() => setSelectedIssue(item)}
            accessibilityRole="button"
            accessibilityLabel={`Inspect civic issue ${item.title}`}
          >
            <CivicCard theme={theme}>
              <View style={styles.rowBetween}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <MapPin size={15} color={theme.primary} />
                  <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 12.5 }}>
                    {item.localityName} • {distanceKm} km
                  </Text>
                </View>
                <StatusChip
                  label={item.isSample ? 'SAMPLE DATA' : t.statuses[item.status]}
                  toneColor={item.isSample ? theme.warning : theme.teal}
                  bgColor={item.isSample ? theme.accentOrangeSoft : theme.tealSoft}
                />
              </View>

              <Text style={[styles.issueTitle, { color: theme.textPrimary }]}>{item.title}</Text>
              <Text style={{ color: theme.textSecondary, fontSize: 12.5, marginTop: 4 }}>{item.description}</Text>

              {item.landmark ? (
                <Text style={{ color: theme.textPrimary, fontSize: 12, marginTop: 6, fontWeight: '600' }}>
                  Landmark: {item.landmark}
                </Text>
              ) : null}

              {item.photoUris.length > 0 && (
                <Image
                  source={{ uri: item.photoUris[0]! }}
                  style={{ width: '100%', height: 140, borderRadius: 8, marginTop: 8 }}
                  resizeMode="cover"
                />
              )}

              <View style={styles.geoFooter}>
                <ShieldCheck size={13} color={theme.teal} />
                <Text style={{ flex: 1, color: theme.textSecondary, fontSize: 11.5 }}>
                  ~330m Grid:{' '}
                  {item.publicLatitude !== null && item.publicLongitude !== null
                    ? `${item.publicLatitude.toFixed(3)}, ${item.publicLongitude.toFixed(3)}`
                    : 'Area centroid'}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Camera size={12} color={theme.primary} />
                  <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 11.5 }}>
                    {language === 'ta' ? 'படம் & இடம் ->' : 'View Photos & Map ->'}
                  </Text>
                </View>
              </View>
            </CivicCard>
          </Pressable>
        ))
      )}

      <IssueDetailModal
        issue={selectedIssue}
        theme={theme}
        onClose={() => setSelectedIssue(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: 40 },
  heading: { fontSize: 21, fontWeight: '800', marginBottom: 10 },
  radarWrapper: { alignItems: 'center', marginTop: 12 },
  radarOuterCircle: {
    width: RADAR_SIZE,
    height: RADAR_SIZE,
    borderRadius: RADAR_RADIUS_PX,
    borderWidth: 2,
    borderStyle: 'dashed',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarInnerCircle: {
    width: RADAR_SIZE * 0.5,
    height: RADAR_SIZE * 0.5,
    borderRadius: RADAR_SIZE * 0.25,
    borderWidth: 1,
  },
  compassLabel: {
    position: 'absolute',
    fontSize: 10.5,
    fontWeight: '800',
  },
  userDotOuter: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userDotCore: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  mapPinDot: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
  filterRow: { flexDirection: 'row', gap: 8 },
  zonePill: { borderWidth: 1, borderRadius: RADIUS.pill, paddingHorizontal: 11, paddingVertical: 6 },
  radiusPill: { flex: 1, borderWidth: 1, borderRadius: RADIUS.pill, paddingVertical: 7, alignItems: 'center' },
  filterPill: { borderWidth: 1, borderRadius: RADIUS.pill, paddingHorizontal: 14, paddingVertical: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  issueTitle: { fontSize: 14.5, fontWeight: '700', marginTop: 8 },
  geoFooter: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
});
