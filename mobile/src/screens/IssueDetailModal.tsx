import React, { useMemo, useState } from 'react';
import { Linking, Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Building2, Camera, Compass, ExternalLink, Flag, MapPin, ShieldCheck } from 'lucide-react-native';
import {
  CIVIC_CATEGORIES,
  CIVIC_SUBCATEGORIES,
  MADURAI_LOCALITIES,
  VERIFIED_DEPARTMENTS,
} from '../data/verifiedMaduraiData.ts';
import { getStrings } from '../localization/index.ts';
import { submitPrivacyOrAbuseRequest } from '../services/privacyService.ts';
import { useAppStore } from '../store/useAppStore.ts';
import type { ThemePalette } from '../theme/tokens.ts';
import { RADIUS, SPACING } from '../theme/tokens.ts';
import type { ComplaintRecord } from '../types/domain.ts';
import { buildPublicMapUrl, findNearbyReferenceAreas } from '../utils/privacyGeo.ts';
import { CivicButton, CivicCard, GeoTaggedPhotoCard, StatusChip } from '../components/ui/CivicUI.tsx';

export function IssueDetailModal({
  issue,
  theme,
  hideCoordinates = false,
  onClose,
  onOpenRouting,
}: {
  issue: ComplaintRecord | null;
  theme: ThemePalette;
  hideCoordinates?: boolean;
  onClose: () => void;
  onOpenRouting?: (issue: ComplaintRecord) => void;
}) {
  const language = useAppStore((s) => s.language);
  const userId = useAppStore((s) => s.userId);
  const accountRole = useAppStore((s) => s.accountRole);
  const resolveComplaintAsCitizen = useAppStore((s) => s.resolveComplaintAsCitizen);
  const adminUpdateComplaintStatus = useAppStore((s) => s.adminUpdateComplaintStatus);
  const reopenComplaint = useAppStore((s) => s.reopenComplaint);
  const t = getStrings(language);
  const [abuseNotice, setAbuseNotice] = useState<string | null>(null);

  const matchedLocality = useMemo(() => {
    if (!issue) return null;
    return (
      MADURAI_LOCALITIES.find(
        (l) =>
          l.id === issue.localityId ||
          l.localityNameEn.toLowerCase() === issue.localityName.toLowerCase(),
      ) ?? null
    );
  }, [issue]);

  const refLat = issue?.publicLatitude ?? matchedLocality?.centerLat ?? null;
  const refLng = issue?.publicLongitude ?? matchedLocality?.centerLng ?? null;

  const nearbyAreas = useMemo(() => {
    if (refLat === null || refLng === null) return [];
    return findNearbyReferenceAreas(refLat, refLng, MADURAI_LOCALITIES, 3);
  }, [refLat, refLng]);

  if (!issue) return null;

  const category = CIVIC_CATEGORIES.find((c) => c.id === issue.categoryId);
  const subcategory = CIVIC_SUBCATEGORIES.find((s) => s.id === issue.subcategoryId);
  const department = VERIFIED_DEPARTMENTS.find((d) => d.id === issue.routedDepartmentId);

  const handleOpenExternalMap = async () => {
    if (refLat === null || refLng === null) return;
    await Linking.openURL(buildPublicMapUrl(refLat, refLng));
  };

  const handleReportAbuse = async () => {
    await submitPrivacyOrAbuseRequest({
      requestType: 'abuse_report',
      userId,
      complaintId: issue.id,
      reason: 'User flagged post from civic issue detail view.',
    });
    setAbuseNotice(
      language === 'ta'
        ? 'புகார் மதிப்பாய்விற்கு அனுப்பப்பட்டது.'
        : 'Flagged for admin civic-scope moderation review.',
    );
  };

  return (
    <Modal visible={Boolean(issue)} animationType="slide" onRequestClose={onClose}>
      <ScrollView style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <Text style={[styles.heading, { color: theme.textPrimary }]} numberOfLines={1}>
            {issue.trackingCode}
          </Text>
          <CivicButton label={language === 'ta' ? 'மூடு' : 'Close'} onPress={onClose} theme={theme} variant="outline" />
        </View>

        <CivicCard theme={theme}>
          <View style={styles.chipRow}>
            <StatusChip
              label={language === 'ta' ? (category?.nameTa ?? issue.categoryId) : (category?.nameEn ?? issue.categoryId)}
              toneColor={theme.primary}
              bgColor={theme.primarySoft}
            />
            <StatusChip
              label={issue.isSample ? 'SAMPLE DATA' : t.statuses[issue.status]}
              toneColor={issue.isSample ? theme.warning : theme.teal}
              bgColor={issue.isSample ? theme.accentOrangeSoft : theme.tealSoft}
            />
          </View>

          <Text style={[styles.title, { color: theme.textPrimary }]}>{issue.title}</Text>
          {subcategory && (
            <Text style={{ color: theme.teal, fontWeight: '700', fontSize: 12.5, marginTop: 4 }}>
              {language === 'ta' ? subcategory.nameTa : subcategory.nameEn} • {issue.severity.toUpperCase()}
            </Text>
          )}
          <Text style={[styles.desc, { color: theme.textSecondary }]}>{issue.description}</Text>
        </CivicCard>

        <CivicCard theme={theme}>
          <View style={styles.sectionHeader}>
            <Camera size={16} color={theme.primary} />
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
              {language === 'ta' ? 'இணைக்கப்பட்ட புகைப்பட ஆதாரம்' : 'Evidence Photos'}
            </Text>
          </View>

          {issue.geoPhotos && issue.geoPhotos.length > 0 ? (
            <View style={styles.photoList}>
              {issue.geoPhotos.map((gp) => (
                <GeoTaggedPhotoCard
                  key={gp.id}
                  uri={gp.uri}
                  localityName={gp.localityName}
                  latitude={gp.latitude}
                  longitude={gp.longitude}
                  accuracyMeters={gp.accuracyMeters}
                  capturedAtIso={gp.capturedAtIso}
                  captureSource={gp.captureSource}
                  hideCoordinates={hideCoordinates}
                  height={210}
                />
              ))}
            </View>
          ) : issue.photoUris.length > 0 ? (
            <View style={styles.photoList}>
              {issue.photoUris.map((uri, idx) => (
                <GeoTaggedPhotoCard
                  key={`${uri}-${idx}`}
                  uri={uri}
                  localityName={issue.localityName}
                  latitude={issue.publicLatitude}
                  longitude={issue.publicLongitude}
                  capturedAtIso={issue.createdAt}
                  captureSource="gallery_with_location"
                  hideCoordinates={hideCoordinates}
                  height={210}
                />
              ))}
            </View>
          ) : (
            <View style={[styles.emptyPhotoBox, { borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}>
              <Text style={{ color: theme.textSecondary, fontSize: 12.5, textAlign: 'center' }}>
                {language === 'ta'
                  ? 'குடிமகன் புகைப்படம் இன்னும் இணைக்கப்படவில்லை.'
                  : 'No photo uploaded by citizen on this record yet. Citizens can attach up to 3 photos when reporting an issue.'}
              </Text>
            </View>
          )}
        </CivicCard>

        <CivicCard theme={theme} style={{ borderColor: theme.teal }}>
          <View style={styles.sectionHeader}>
            <MapPin size={16} color={theme.teal} />
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
              {language === 'ta' ? 'இடம் & அருகிலுள்ள அடையாளங்கள்' : 'Location & Nearby Madurai Landmarks'}
            </Text>
          </View>

          <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 14 }}>
            {language === 'ta' && matchedLocality ? matchedLocality.localityNameTa : issue.localityName}
            {matchedLocality ? ` (${matchedLocality.zoneName}${matchedLocality.postalCode ? ` • ${matchedLocality.postalCode}` : ''})` : ''}
          </Text>

          <Text style={{ color: theme.textPrimary, fontSize: 13, marginTop: 6 }}>
            <Text style={{ fontWeight: '700' }}>
              {language === 'ta' ? 'அடையாளம்: ' : 'Landmark: '}
            </Text>
            {issue.landmark || (language === 'ta' ? 'குறிப்பிடப்படவில்லை' : 'Area intersection / public street')}
          </Text>

          {!hideCoordinates && refLat !== null && refLng !== null && (
            <View style={styles.geoBox}>
              <View style={styles.inlineRow}>
                <ShieldCheck size={14} color={theme.teal} />
                <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                  {language === 'ta'
                    ? `~330 மீ பொது வரைபட இடம்: ${refLat.toFixed(4)}, ${refLng.toFixed(4)}`
                    : `~330m Public Civic Area Coordinates: ${refLat.toFixed(4)}, ${refLng.toFixed(4)}`}
                </Text>
              </View>
              <View style={{ marginTop: 10 }}>
                <CivicButton
                  label={language === 'ta' ? 'வரைபடத்தில் இடத்தைத் திறக்கவும்' : 'Open Public Area on Map'}
                  onPress={handleOpenExternalMap}
                  theme={theme}
                  variant="secondary"
                />
              </View>
            </View>
          )}

          {nearbyAreas.length > 0 && (
            <View style={styles.nearbySection}>
              <View style={styles.inlineRow}>
                <Compass size={14} color={theme.primary} />
                <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 12.5 }}>
                  {language === 'ta' ? 'அருகிலுள்ள மதுரைப் பகுதிகள்:' : 'Nearby Madurai Civic Zones:'}
                </Text>
              </View>
              {nearbyAreas.map(({ area, distanceKm }) => (
                <Text key={area.id} style={{ color: theme.textSecondary, fontSize: 12.5, marginTop: 3 }}>
                  • {language === 'ta' ? area.localityNameTa : area.localityNameEn} — {distanceKm} km
                </Text>
              ))}
            </View>
          )}
        </CivicCard>

        <CivicCard theme={theme}>
          <View style={styles.sectionHeader}>
            <Building2 size={16} color={theme.primary} />
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
              {language === 'ta' ? 'பரிந்துரைக்கப்பட்ட துறை' : 'Routed Official Authority'}
            </Text>
          </View>
          <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 14 }}>
            {department ? (language === 'ta' ? department.nameTa : department.nameEn) : issue.routedDepartmentId}
          </Text>
          {department?.helplineNumber && (
            <Text style={{ color: theme.teal, fontWeight: '700', marginTop: 4 }}>
              Helpline: {department.helplineNumber}
            </Text>
          )}
          {(!issue.isSample && (issue.userId === userId || accountRole === 'admin')) && (
            <View style={{ marginTop: 10, gap: 8 }}>
              {issue.status !== 'resolved_verified' ? (
                <CivicButton
                  label={
                    accountRole === 'admin'
                      ? 'Admin: Mark Issue Resolved'
                      : language === 'ta'
                        ? 'பிரச்சனை தீர்ந்தது எனக் குறி'
                        : 'Mark as Resolved (Fixed on Ground)'
                  }
                  onPress={() => {
                    if (accountRole === 'admin') {
                      adminUpdateComplaintStatus(issue.id, 'resolved_verified', 'Admin marked resolved from report details.');
                    } else {
                      resolveComplaintAsCitizen(issue.id);
                    }
                    onClose();
                  }}
                  theme={theme}
                  variant="secondary"
                />
              ) : (
                <CivicButton
                  label={language === 'ta' ? 'புகாரை மீண்டும் திறக்கவும்' : 'Reopen Civic Issue'}
                  onPress={() => {
                    reopenComplaint(issue.id);
                    onClose();
                  }}
                  theme={theme}
                  variant="outline"
                />
              )}
            </View>
          )}
          {onOpenRouting && !issue.isSample && (
            <View style={{ marginTop: 10 }}>
              <CivicButton
                label={language === 'ta' ? 'அதிகாரப்பூர்வ சமர்ப்பிப்பு நிலை' : 'Open Routing & Official Handoff'}
                onPress={() => {
                  onClose();
                  onOpenRouting(issue);
                }}
                theme={theme}
                variant="outline"
              />
            </View>
          )}
        </CivicCard>

        <View style={{ gap: 8 }}>
          <CivicButton
            label={language === 'ta' ? 'தவறான / பொது அல்லாத பதிவாகப் புகார் செய்' : 'Report Non-Civic / False Post'}
            onPress={handleReportAbuse}
            theme={theme}
            variant="outline"
          />
          {abuseNotice && (
            <Text style={{ color: theme.accentOrange, fontWeight: '700', textAlign: 'center', fontSize: 12.5 }}>
              {abuseNotice}
            </Text>
          )}
        </View>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: 48 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  heading: { fontSize: 17, fontWeight: '800', flex: 1 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  title: { fontSize: 17, fontWeight: '800', lineHeight: 23 },
  desc: { fontSize: 13.5, lineHeight: 20, marginTop: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 8 },
  sectionTitle: { fontSize: 14.5, fontWeight: '800' },
  photoList: { gap: 10 },
  photoPreview: { width: '100%', height: 210, borderRadius: RADIUS.sm, borderWidth: 1 },
  emptyPhotoBox: { borderWidth: 1, borderRadius: RADIUS.sm, padding: 14 },
  geoBox: { marginTop: 10 },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  nearbySection: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
});
