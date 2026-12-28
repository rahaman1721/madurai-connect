import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  CIVIC_CATEGORIES,
  CIVIC_SUBCATEGORIES,
  MADURAI_LOCALITIES,
} from '../data/verifiedMaduraiData.ts';
import { getStrings } from '../localization/index.ts';
import { requestAiClassification, requestAiPolish } from '../services/aiAssistService.ts';
import { buildValidatedComplaintRecord } from '../services/complaintService.ts';
import { requestOptionalCivicLocation } from '../services/locationService.ts';
import { getSupabaseClient, isDevAuthBypassAllowed } from '../services/supabaseClient.ts';
import { useAppStore } from '../store/useAppStore.ts';
import type { ThemePalette } from '../theme/tokens.ts';
import { RADIUS, SPACING } from '../theme/tokens.ts';
import type { CapturedPhotoEvidence, ComplaintRecord, SeverityLevel } from '../types/domain.ts';
import {
  ComplaintInputSchema,
  normalizeAndValidateIndianMobile,
} from '../utils/complaintValidation.ts';
import { findPossibleDuplicates } from '../utils/duplicateFinder.ts';
import { buildGeoPhotoEvidence } from '../utils/geoPhotoStamp.ts';
import {
  CivicButton,
  CivicCard,
  EmergencyAlertStrip,
  GeoTaggedPhotoCard,
  IndependenceBanner,
} from '../components/ui/CivicUI.tsx';

export function ReportComplaintScreen({
  theme,
  onCreatedAndOpenRouting,
}: {
  theme: ThemePalette;
  onCreatedAndOpenRouting: (record: ComplaintRecord) => void;
}) {
  const language = useAppStore((s) => s.language);
  const userId = useAppStore((s) => s.userId);
  const isPhoneVerified = useAppStore((s) => s.isPhoneVerified);
  const verifiedName = useAppStore((s) => s.displayName);
  const verifiedPhoneMask = useAppStore((s) => s.phoneMask);
  const verifyCitizenReporter = useAppStore((s) => s.verifyCitizenReporter);
  const userLocation = useAppStore((s) => s.userLocation);
  const setUserLocation = useAppStore((s) => s.setUserLocation);
  const existingComplaints = useAppStore((s) => s.complaints);
  const addComplaint = useAppStore((s) => s.addComplaint);
  const saveDraft = useAppStore((s) => s.saveDraft);

  const t = getStrings(language);

  const [reporterName, setReporterName] = useState(isPhoneVerified ? verifiedName : '');
  const [reporterMobile, setReporterMobile] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [localTestChallenge, setLocalTestChallenge] = useState<string | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);

  const [categoryId, setCategoryId] = useState<string>('roads');
  const [subcategoryId, setSubcategoryId] = useState<string>('pothole');
  const [localityId, setLocalityId] = useState<string>(userLocation?.localityId ?? 'loc-anna-nagar');
  const [localityName, setLocalityName] = useState<string>(userLocation?.localityName ?? 'Anna Nagar');
  const [highwayOverride, setHighwayOverride] = useState(false);
  const [landmark, setLandmark] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<SeverityLevel>('medium');
  const [exactCoords, setExactCoords] = useState<{ lat: number; lng: number; accuracy?: number | null } | null>(
    userLocation ? { lat: userLocation.latitude, lng: userLocation.longitude, accuracy: userLocation.accuracyMeters } : null,
  );
  const [photoUris, setPhotoUris] = useState<string[]>([]);
  const [geoPhotos, setGeoPhotos] = useState<CapturedPhotoEvidence[]>([]);
  const [isPublicMapVisible, setIsPublicMapVisible] = useState(true);
  const [aiConsent, setAiConsent] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    requestOptionalCivicLocation().then((res) => {
      if (!active || !res.granted || res.latitude === null || res.longitude === null) return;
      setExactCoords({ lat: res.latitude, lng: res.longitude });
      if (res.nearestLocality) {
        setLocalityId(res.nearestLocality.id);
        setLocalityName(res.nearestLocality.localityNameEn);
        setUserLocation({
          latitude: res.latitude,
          longitude: res.longitude,
          accuracyMeters: res.accuracyMeters,
          localityId: res.nearestLocality.id,
          localityName: res.nearestLocality.localityNameEn,
          isGpsLive: true,
        });
      }
    });
    return () => {
      active = false;
    };
  }, [setUserLocation]);

  const matchingSubcategories = useMemo(
    () => CIVIC_SUBCATEGORIES.filter((s) => s.categoryId === categoryId),
    [categoryId],
  );

  const selectedSub = useMemo(
    () => CIVIC_SUBCATEGORIES.find((s) => s.id === subcategoryId),
    [subcategoryId],
  );

  const duplicates = useMemo(
    () =>
      title.length >= 6
        ? findPossibleDuplicates(
            { categoryId, localityName, title, description },
            existingComplaints,
          )
        : [],
    [categoryId, localityName, title, description, existingComplaints],
  );

  const handleCategoryChange = (nextCategory: string) => {
    setCategoryId(nextCategory);
    const firstSub = CIVIC_SUBCATEGORIES.find((s) => s.categoryId === nextCategory);
    if (firstSub) {
      setSubcategoryId(firstSub.id);
      setSeverity(firstSub.defaultSeverity);
    }
  };

  const handleDetectLocation = async () => {
    const res = await requestOptionalCivicLocation();
    if (!res.granted || res.latitude === null || res.longitude === null) {
      setFeedback('Location permission skipped — please choose your Madurai locality manually.');
      return;
    }
    setExactCoords({ lat: res.latitude, lng: res.longitude });
    if (res.nearestLocality) {
      setLocalityId(res.nearestLocality.id);
      setLocalityName(res.nearestLocality.localityNameEn);
      setUserLocation({
        latitude: res.latitude,
        longitude: res.longitude,
        localityId: res.nearestLocality.id,
        localityName: res.nearestLocality.localityNameEn,
        isGpsLive: true,
      });
    }
    setFeedback(
      res.outsideMaduraiWarning
        ? 'GPS coordinates appear outside Madurai district bounds. Please confirm locality manually.'
        : `Nearest locality identified: ${res.nearestLocality?.localityNameEn ?? 'Madurai'} (~330m snapped for public map).`,
    );
  };

  const resolveCaptureCoordinates = async () => {
    const gps = await requestOptionalCivicLocation();
    if (gps.granted && gps.latitude !== null && gps.longitude !== null) {
      setExactCoords({ lat: gps.latitude, lng: gps.longitude, accuracy: gps.accuracyMeters });
      if (gps.nearestLocality) {
        setLocalityId(gps.nearestLocality.id);
        setLocalityName(gps.nearestLocality.localityNameEn);
      }
      return {
        lat: gps.latitude,
        lng: gps.longitude,
        acc: gps.accuracyMeters,
        loc: gps.nearestLocality?.localityNameEn ?? localityName,
      };
    }
    return {
      lat: exactCoords?.lat ?? null,
      lng: exactCoords?.lng ?? null,
      acc: exactCoords?.accuracy ?? null,
      loc: localityName,
    };
  };

  const handleCaptureGpsCameraPhoto = async () => {
    const cameraPerm = await ImagePicker.requestCameraPermissionsAsync();
    if (!cameraPerm.granted) {
      setFeedback('Camera permission is required to capture a GPS-tagged photo.');
      return;
    }

    const [locSnap, result] = await Promise.all([
      resolveCaptureCoordinates(),
      ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.75,
        exif: true,
      }),
    ]);

    if (!result.canceled && result.assets[0]?.uri) {
      const asset = result.assets[0];
      const exifLat = typeof asset.exif?.GPSLatitude === 'number' ? asset.exif.GPSLatitude : locSnap.lat;
      const exifLng = typeof asset.exif?.GPSLongitude === 'number' ? asset.exif.GPSLongitude : locSnap.lng;

      const geoRecord = buildGeoPhotoEvidence({
        uri: asset.uri,
        latitude: exifLat,
        longitude: exifLng,
        accuracyMeters: locSnap.acc,
        localityName: locSnap.loc,
        captureSource: 'camera_live_gps',
      });
      setPhotoUris((prev) => [...prev, asset.uri].slice(0, 3));
      setGeoPhotos((prev) => [...prev, geoRecord].slice(0, 3));
      setFeedback(`GPS Camera captured & stamped: ${geoRecord.stampLabel}`);
    }
  };

  const handleAttachPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setFeedback('Media library permission is optional and was declined.');
      return;
    }
    const [locSnap, result] = await Promise.all([
      resolveCaptureCoordinates(),
      ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.7,
        exif: true,
      }),
    ]);
    if (!result.canceled && result.assets[0]?.uri) {
      const asset = result.assets[0];
      const exifLat = typeof asset.exif?.GPSLatitude === 'number' ? asset.exif.GPSLatitude : locSnap.lat;
      const exifLng = typeof asset.exif?.GPSLongitude === 'number' ? asset.exif.GPSLongitude : locSnap.lng;

      const geoRecord = buildGeoPhotoEvidence({
        uri: asset.uri,
        latitude: exifLat,
        longitude: exifLng,
        accuracyMeters: locSnap.acc,
        localityName: locSnap.loc,
        captureSource: 'gallery_with_location',
      });
      setPhotoUris((prev) => [...prev, asset.uri].slice(0, 3));
      setGeoPhotos((prev) => [...prev, geoRecord].slice(0, 3));
    }
  };

  const handleAiClassify = async () => {
    try {
      const suggestion = await requestAiClassification({
        consentGranted: aiConsent,
        title,
        description,
        locality: localityName,
        language,
      });
      if (suggestion.rejected) {
        setFeedback(t.report.nonCivicBlocked);
        return;
      }
      handleCategoryChange(suggestion.suggestedCategoryId);
      setSubcategoryId(suggestion.suggestedSubcategoryId);
      setFeedback(`AI (${suggestion.source}): ${suggestion.rationale}`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Enable optional AI consent first.');
    }
  };

  const handleAiPolish = async () => {
    try {
      const res = await requestAiPolish({
        consentGranted: aiConsent,
        title,
        description,
        locality: localityName,
        language,
      });
      setTitle(res.polishedTitle);
      setDescription(res.polishedDescription);
      setFeedback(`Polished locally/safely (${res.source}). Review accuracy before submitting.`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Enable optional AI consent first.');
    }
  };

  const handleSaveOfflineDraft = async () => {
    await saveDraft({
      localDraftId: `draft-${Date.now()}`,
      categoryId,
      subcategoryId,
      title,
      description,
      localityId,
      localityName,
      landmark,
      severity,
      exactLatitude: exactCoords?.lat ?? null,
      exactLongitude: exactCoords?.lng ?? null,
      photoUris,
      isPublicMapVisible,
      updatedAt: new Date().toISOString(),
      syncStatus: 'local_only',
    });
    setFeedback('Saved safely to offline draft queue.');
  };

  const handleRequestReporterOtp = async () => {
    if (reporterName.trim().length < 2) {
      setFeedback(language === 'ta' ? 'உங்கள் முழுப் பெயரை உள்ளிடவும்.' : 'Please enter your full name first.');
      return;
    }
    const mobileCheck = normalizeAndValidateIndianMobile(reporterMobile);
    if (!mobileCheck.valid || !mobileCheck.e164) {
      setFeedback(mobileCheck.error ?? 'Invalid mobile number.');
      return;
    }

    const client = getSupabaseClient();
    if (client) {
      setOtpBusy(true);
      const { error } = await client.auth.signInWithOtp({ phone: mobileCheck.e164 });
      setOtpBusy(false);
      if (error) {
        setFeedback(error.message);
        return;
      }
      setOtpRequested(true);
      setLocalTestChallenge(null);
      setFeedback(`Real SMS OTP sent to ${mobileCheck.masked}. Enter it below to verify.`);
      return;
    }

    // Without live SMS keys, generate a per-request 6-digit sandbox challenge ONLY outside production builds.
    if (process.env.NODE_ENV === 'production' && !isDevAuthBypassAllowed()) {
      setFeedback(
        'Live SMS OTP provider is not configured. Configure Firebase Phone Auth or Supabase Auth SMS in production.',
      );
      return;
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setLocalTestChallenge(code);
    setOtpRequested(true);
    setFeedback(
      `Local Test Sandbox Mode (No live SMS provider linked yet): Enter test OTP ${code} to verify ${mobileCheck.masked}.`,
    );
  };

  const handleVerifyReporterOtp = async () => {
    const mobileCheck = normalizeAndValidateIndianMobile(reporterMobile);
    if (!mobileCheck.valid || !mobileCheck.e164 || !mobileCheck.masked) {
      setFeedback(mobileCheck.error ?? 'Invalid mobile number.');
      return;
    }

    const client = getSupabaseClient();
    if (client) {
      setOtpBusy(true);
      const { data, error } = await client.auth.verifyOtp({
        phone: mobileCheck.e164,
        token: otpInput.trim(),
        type: 'sms',
      });
      setOtpBusy(false);
      if (error || !data.user) {
        setFeedback(error?.message ?? 'Incorrect or expired OTP.');
        return;
      }
      verifyCitizenReporter(reporterName.trim(), mobileCheck.masked, data.user.id);
      setFeedback(`Mobile verified cleanly (${mobileCheck.masked}). Ready to submit!`);
      return;
    }

    if (!localTestChallenge || otpInput.trim() !== localTestChallenge) {
      setFeedback('Incorrect OTP code. Please enter the 6-digit verification code.');
      return;
    }
    verifyCitizenReporter(reporterName.trim(), mobileCheck.masked);
    setLocalTestChallenge(null);
    setOtpRequested(false);
    setFeedback(`Test verification passed for ${reporterName.trim()} (${mobileCheck.masked}).`);
  };

  const handleReviewAndRoute = async () => {
    if (!isPhoneVerified) {
      setFeedback(
        language === 'ta'
          ? 'போலி புகார்களைத் தடுக்க, சமர்ப்பிப்பதற்கு முன் உங்கள் பெயர் மற்றும் கைபேசி எண்ணை OTP மூலம் உறுதிப்படுத்தவும்.'
          : 'To prevent fake/abusive reports, please verify your Name & Mobile Number with OTP before submitting.',
      );
      return;
    }
    const parsed = ComplaintInputSchema.safeParse({
      categoryId,
      subcategoryId,
      title,
      description,
      localityName,
      landmark,
      severity,
      isPublicMapVisible,
      highwayOverride,
    });

    if (!parsed.success) {
      setFeedback(parsed.error.issues[0]?.message ?? 'Please check the complaint fields.');
      return;
    }

    const record = buildValidatedComplaintRecord(userId, parsed.data, {
      localityId,
      exactLatitude: exactCoords?.lat ?? MADURAI_LOCALITIES.find((l) => l.id === localityId)?.centerLat ?? null,
      exactLongitude: exactCoords?.lng ?? MADURAI_LOCALITIES.find((l) => l.id === localityId)?.centerLng ?? null,
      photoUris,
      geoPhotos,
      language,
    });

    await addComplaint(record);
    setFeedback(null);
    onCreatedAndOpenRouting(record);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={styles.container}>
      <Text style={[styles.heading, { color: theme.textPrimary }]}>{t.report.wizardTitle}</Text>
      <IndependenceBanner text={t.civicScopeNotice} theme={theme} compact />

      {selectedSub?.requiresEmergencyBanner && (
        <EmergencyAlertStrip text={t.home.emergencyStrip} theme={theme} />
      )}

      <CivicCard theme={theme}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          {t.report.selectCategory}
        </Text>
        <View style={styles.chipGrid}>
          {CIVIC_CATEGORIES.map((cat) => {
            const active = cat.id === categoryId;
            return (
              <Pressable
                key={cat.id}
                onPress={() => handleCategoryChange(cat.id)}
                style={[
                  styles.pillBtn,
                  {
                    borderColor: active ? cat.accentColor : theme.border,
                    backgroundColor: active ? theme.primarySoft : theme.surfaceElevated,
                  },
                ]}
              >
                <Text style={{ color: theme.textPrimary, fontSize: 12.5, fontWeight: active ? '700' : '500' }}>
                  {language === 'ta' ? cat.nameTa : cat.nameEn}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionTitle, { color: theme.textPrimary, marginTop: 14 }]}>
          {t.report.selectSubcategory}
        </Text>
        <View style={styles.chipGrid}>
          {matchingSubcategories.map((sub) => {
            const active = sub.id === subcategoryId;
            return (
              <Pressable
                key={sub.id}
                onPress={() => {
                  setSubcategoryId(sub.id);
                  setSeverity(sub.defaultSeverity);
                }}
                style={[
                  styles.pillBtn,
                  {
                    borderColor: active ? theme.teal : theme.border,
                    backgroundColor: active ? theme.tealSoft : theme.surfaceElevated,
                  },
                ]}
              >
                <Text style={{ color: theme.textPrimary, fontSize: 12, fontWeight: active ? '700' : '500' }}>
                  {language === 'ta' ? sub.nameTa : sub.nameEn}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </CivicCard>

      <CivicCard theme={theme}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          {t.report.selectLocality}
        </Text>
        <View style={styles.chipGrid}>
          {MADURAI_LOCALITIES.map((loc) => {
            const active = loc.id === localityId;
            return (
              <Pressable
                key={loc.id}
                onPress={() => {
                  setLocalityId(loc.id);
                  setLocalityName(loc.localityNameEn);
                  setExactCoords({ lat: loc.centerLat, lng: loc.centerLng });
                }}
                style={[
                  styles.pillBtn,
                  {
                    borderColor: active ? theme.primary : theme.border,
                    backgroundColor: active ? theme.primarySoft : theme.surfaceElevated,
                  },
                ]}
              >
                <Text style={{ color: theme.textPrimary, fontSize: 12 }}>
                  {language === 'ta' ? loc.localityNameTa : loc.localityNameEn}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={{ marginTop: 10 }}>
          <CivicButton
            label="Detect Approximate Madurai Locality (Optional GPS)"
            onPress={handleDetectLocation}
            theme={theme}
            variant="outline"
          />
        </View>

        {categoryId === 'roads' && (
          <View style={styles.switchRow}>
            <Switch value={highwayOverride} onValueChange={setHighwayOverride} />
            <Text style={{ flex: 1, color: theme.textSecondary, fontSize: 12.5 }}>
              {t.report.highwayToggle}
            </Text>
          </View>
        )}
      </CivicCard>

      <CivicCard theme={theme}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          {t.report.issueDetails}
        </Text>
        <Text style={[styles.label, { color: theme.textPrimary }]}>{t.report.titleLabel}</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="e.g., Large waterlogged pothole near Anna Bus Stand"
          placeholderTextColor={theme.textSecondary}
          style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}
        />

        <Text style={[styles.label, { color: theme.textPrimary }]}>{t.report.descLabel}</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          placeholder="Describe location on road/street, duration, and public impact..."
          placeholderTextColor={theme.textSecondary}
          style={[
            styles.input,
            styles.textArea,
            { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.surfaceElevated },
          ]}
        />

        <Text style={[styles.label, { color: theme.textPrimary }]}>{t.report.landmarkLabel}</Text>
        <TextInput
          value={landmark}
          onChangeText={setLandmark}
          placeholder="e.g., Opposite Corporation Park gate"
          placeholderTextColor={theme.textSecondary}
          style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}
        />

        <View style={styles.switchRow}>
          <Switch value={aiConsent} onValueChange={setAiConsent} />
          <Text style={{ flex: 1, color: theme.textSecondary, fontSize: 12 }}>{t.report.aiConsentLabel}</Text>
        </View>

        {aiConsent && (
          <View style={styles.rowGap}>
            <View style={{ flex: 1 }}>
              <CivicButton label={t.report.aiClassifyBtn} onPress={handleAiClassify} theme={theme} variant="outline" />
            </View>
            <View style={{ flex: 1 }}>
              <CivicButton label={t.report.aiPolishBtn} onPress={handleAiPolish} theme={theme} variant="outline" />
            </View>
          </View>
        )}

        <View style={styles.switchRow}>
          <Switch value={isPublicMapVisible} onValueChange={setIsPublicMapVisible} />
          <Text style={{ flex: 1, color: theme.textSecondary, fontSize: 12 }}>
            {t.report.mapVisibilityLabel}
          </Text>
        </View>

        <View style={{ marginTop: 10, gap: 8 }}>
          <CivicButton
            label={`${
              language === 'ta' ? 'GPS கேமரா புகைப்படம் எடுக்கவும்' : 'Capture with GPS Camera'
            } (${photoUris.length}/3)`}
            onPress={handleCaptureGpsCameraPhoto}
            theme={theme}
            variant="secondary"
          />
          <CivicButton
            label={`${t.report.attachPhotoBtn} (${photoUris.length}/3)`}
            onPress={handleAttachPhoto}
            theme={theme}
            variant="outline"
          />
          {geoPhotos.length > 0 && (
            <View style={{ gap: 10, marginTop: 6 }}>
              {geoPhotos.map((gp) => (
                <GeoTaggedPhotoCard
                  key={gp.id}
                  uri={gp.uri}
                  localityName={gp.localityName}
                  latitude={gp.latitude}
                  longitude={gp.longitude}
                  accuracyMeters={gp.accuracyMeters}
                  capturedAtIso={gp.capturedAtIso}
                  captureSource={gp.captureSource}
                  height={165}
                />
              ))}
            </View>
          )}
        </View>
      </CivicCard>

      {duplicates.length > 0 && (
        <CivicCard theme={theme} style={{ borderColor: theme.accentOrange }}>
          <Text style={{ color: theme.accentOrange, fontWeight: '800', marginBottom: 4 }}>
            {t.report.duplicateWarningTitle}
          </Text>
          {duplicates.map((dup) => (
            <Text key={dup.complaint.id} style={{ color: theme.textSecondary, fontSize: 12.5, marginTop: 3 }}>
              • {dup.complaint.title} ({dup.complaint.localityName})
            </Text>
          ))}
        </CivicCard>
      )}

      {/* Anti-Fake-Report Gate: Name + Mobile + OTP directly inside Report Submission */}
      <CivicCard theme={theme} style={{ borderColor: isPhoneVerified ? theme.teal : theme.primary }}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          {language === 'ta'
            ? '5. புகாரளிப்பவர் சரிபார்ப்பு (பெயர் & கைபேசி OTP)'
            : '5. Reporter Verification (Anti-Fake-Report Gate)'}
        </Text>
        {isPhoneVerified ? (
          <Text style={{ color: theme.teal, fontWeight: '700', fontSize: 13 }}>
            Verified Citizen: {verifiedName} ({verifiedPhoneMask})
          </Text>
        ) : (
          <>
            <Text style={{ color: theme.textSecondary, fontSize: 12.5, marginBottom: 8 }}>
              {language === 'ta'
                ? 'போலி எண்கள் மற்றும் தவறான புகார்களைத் தடுக்க பெயர் + 10 இலக்க கைபேசி எண் OTP அவசியம்.'
                : 'No sign-in wall to browse! Mobile OTP verification is required only when submitting a civic report to stop fake-number abuse.'}
            </Text>
            <Text style={[styles.label, { color: theme.textPrimary }]}>
              {language === 'ta' ? 'உங்கள் முழுப் பெயர்' : 'Reporter Full Name'}
            </Text>
            <TextInput
              value={reporterName}
              onChangeText={setReporterName}
              placeholder="e.g., Karthik M"
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}
            />
            <Text style={[styles.label, { color: theme.textPrimary }]}>
              {language === 'ta' ? 'கைபேசி எண் (+91)' : 'Mobile Number (+91)'}
            </Text>
            <TextInput
              value={reporterMobile}
              onChangeText={setReporterMobile}
              placeholder="+91 98421 00112"
              placeholderTextColor={theme.textSecondary}
              keyboardType="phone-pad"
              style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}
            />
            {!otpRequested ? (
              <View style={{ marginTop: 10 }}>
                <CivicButton
                  label={otpBusy ? '...' : language === 'ta' ? 'OTP அனுப்புக' : 'Send Mobile OTP'}
                  onPress={handleRequestReporterOtp}
                  theme={theme}
                  disabled={otpBusy}
                />
              </View>
            ) : (
              <View style={{ marginTop: 10 }}>
                <Text style={[styles.label, { color: theme.textPrimary }]}>
                  {language === 'ta' ? '6 இலக்க OTP உள்ளிடவும்' : 'Enter 6-digit OTP'}
                </Text>
                <TextInput
                  value={otpInput}
                  onChangeText={setOtpInput}
                  placeholder="6-digit OTP"
                  placeholderTextColor={theme.textSecondary}
                  keyboardType="number-pad"
                  maxLength={6}
                  style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}
                />
                <View style={{ marginTop: 10 }}>
                  <CivicButton
                    label={otpBusy ? '...' : language === 'ta' ? 'OTP உறுதி செய்க' : 'Verify Mobile OTP'}
                    onPress={handleVerifyReporterOtp}
                    theme={theme}
                    variant="secondary"
                    disabled={otpBusy}
                  />
                </View>
              </View>
            )}
          </>
        )}
      </CivicCard>

      {feedback && (
        <CivicCard theme={theme} style={{ borderColor: theme.accentOrange }}>
          <Text style={{ color: theme.accentOrange, fontWeight: '600', fontSize: 13 }}>{feedback}</Text>
        </CivicCard>
      )}

      <View style={styles.rowGap}>
        <View style={{ flex: 1 }}>
          <CivicButton label={t.report.saveOfflineBtn} onPress={handleSaveOfflineDraft} theme={theme} variant="outline" />
        </View>
        <View style={{ flex: 1 }}>
          <CivicButton label={t.report.reviewAndRouteBtn} onPress={handleReviewAndRoute} theme={theme} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: 48 },
  heading: { fontSize: 21, fontWeight: '800', marginBottom: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700', marginBottom: 8 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pillBtn: { borderWidth: 1, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 7 },
  label: { fontSize: 12.5, fontWeight: '700', marginTop: 8, marginBottom: 5 },
  input: { borderWidth: 1, borderRadius: RADIUS.sm, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14 },
  textArea: { minHeight: 88, textAlignVertical: 'top' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  rowGap: { flexDirection: 'row', gap: 10, marginTop: 10 },
});
