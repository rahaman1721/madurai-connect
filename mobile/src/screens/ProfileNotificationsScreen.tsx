import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Bell, Shield, Trash2 } from 'lucide-react-native';
import { getStrings } from '../localization/index.ts';
import { buildPrivacyExportPayload, submitPrivacyOrAbuseRequest } from '../services/privacyService.ts';
import { useAppStore } from '../store/useAppStore.ts';
import type { ThemePalette } from '../theme/tokens.ts';
import { RADIUS, SPACING } from '../theme/tokens.ts';
import { CivicButton, CivicCard, IndependenceBanner } from '../components/ui/CivicUI.tsx';

export function ProfileNotificationsScreen({ theme }: { theme: ThemePalette }) {
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const themePreference = useAppStore((s) => s.themePreference);
  const setThemePreference = useAppStore((s) => s.setThemePreference);
  const userId = useAppStore((s) => s.userId);
  const displayName = useAppStore((s) => s.displayName);
  const phoneMask = useAppStore((s) => s.phoneMask);
  const complaints = useAppStore((s) => s.complaints);
  const notifications = useAppStore((s) => s.notifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const signOut = useAppStore((s) => s.signOut);
  const wipeLocalCitizenData = useAppStore((s) => s.wipeLocalCitizenData);

  const t = getStrings(language);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleExport = async () => {
    const mine = complaints.filter((c) => !c.isSample);
    const json = buildPrivacyExportPayload(userId, mine);
    await Clipboard.setStringAsync(json);
    await submitPrivacyOrAbuseRequest({
      requestType: 'data_export',
      userId,
      reason: 'User exported personal civic complaints JSON.',
    });
    setStatusMessage(`Exported ${mine.length} complaint(s) as JSON to your clipboard.`);
  };

  const handleRequestDeletion = async () => {
    await submitPrivacyOrAbuseRequest({
      requestType: 'account_deletion',
      userId,
      reason: 'User initiated account and personal data deletion.',
    });
    wipeLocalCitizenData();
    setStatusMessage('Local session wiped and account deletion request logged.');
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={styles.container}>
      <Text style={[styles.heading, { color: theme.textPrimary }]}>{t.profile.title}</Text>
      <IndependenceBanner text={t.disclaimerBanner} theme={theme} compact />

      <CivicCard theme={theme}>
        <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 15 }}>
          {displayName} ({phoneMask || 'Public Preview Citizen'})
        </Text>

        <Text style={[styles.subLabel, { color: theme.textSecondary }]}>{t.profile.languageLabel}</Text>
        <View style={styles.rowGap}>
          <Pressable
            onPress={() => setLanguage('en')}
            style={[
              styles.optBtn,
              {
                borderColor: language === 'en' ? theme.primary : theme.border,
                backgroundColor: language === 'en' ? theme.primarySoft : theme.surfaceElevated,
              },
            ]}
          >
            <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>English</Text>
          </Pressable>
          <Pressable
            onPress={() => setLanguage('ta')}
            style={[
              styles.optBtn,
              {
                borderColor: language === 'ta' ? theme.primary : theme.border,
                backgroundColor: language === 'ta' ? theme.primarySoft : theme.surfaceElevated,
              },
            ]}
          >
            <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>தமிழ்</Text>
          </Pressable>
        </View>

        <Text style={[styles.subLabel, { color: theme.textSecondary }]}>{t.profile.themeLabel}</Text>
        <View style={styles.rowGap}>
          {(['light', 'dark', 'system'] as const).map((mode) => (
            <Pressable
              key={mode}
              onPress={() => setThemePreference(mode)}
              style={[
                styles.optBtn,
                {
                  borderColor: themePreference === mode ? theme.teal : theme.border,
                  backgroundColor: themePreference === mode ? theme.tealSoft : theme.surfaceElevated,
                },
              ]}
            >
              <Text style={{ color: theme.textPrimary, fontWeight: '700', textTransform: 'capitalize' }}>
                {mode}
              </Text>
            </Pressable>
          ))}
        </View>
      </CivicCard>

      <CivicCard theme={theme}>
        <View style={styles.cardHeader}>
          <Bell size={16} color={theme.primary} />
          <Text style={{ color: theme.textPrimary, fontWeight: '800', fontSize: 15 }}>
            {t.profile.notificationsLabel}
          </Text>
        </View>
        {notifications.map((n) => (
          <Pressable
            key={n.id}
            onPress={() => markNotificationRead(n.id)}
            style={[
              styles.notifItem,
              {
                borderColor: n.isRead ? theme.border : theme.teal,
                backgroundColor: n.isRead ? theme.surfaceElevated : theme.tealSoft,
              },
            ]}
          >
            <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 13.5 }}>
              {language === 'ta' ? n.titleTa : n.titleEn}
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 12, marginTop: 3 }}>
              {language === 'ta' ? n.bodyTa : n.bodyEn}
            </Text>
          </Pressable>
        ))}
      </CivicCard>

      <CivicCard theme={theme}>
        <View style={styles.cardHeader}>
          <Shield size={16} color={theme.teal} />
          <Text style={{ color: theme.textPrimary, fontWeight: '800', fontSize: 15 }}>
            {t.profile.legalLinksTitle}
          </Text>
        </View>
        <View style={{ gap: 8 }}>
          <CivicButton label={t.profile.privacyExportBtn} onPress={handleExport} theme={theme} variant="outline" />
          <CivicButton label={t.profile.privacyDeleteBtn} onPress={handleRequestDeletion} theme={theme} variant="danger" />
          <CivicButton label={t.profile.signOutBtn} onPress={signOut} theme={theme} variant="outline" />
        </View>
        {statusMessage && (
          <View style={styles.feedbackRow}>
            <Trash2 size={14} color={theme.teal} />
            <Text style={{ flex: 1, color: theme.teal, fontWeight: '600', fontSize: 12.5 }}>{statusMessage}</Text>
          </View>
        )}
      </CivicCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: 40 },
  heading: { fontSize: 21, fontWeight: '800', marginBottom: 10 },
  subLabel: { fontSize: 12.5, fontWeight: '700', marginTop: 14, marginBottom: 6 },
  rowGap: { flexDirection: 'row', gap: 8 },
  optBtn: { flex: 1, borderWidth: 1, borderRadius: RADIUS.sm, paddingVertical: 10, alignItems: 'center' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  notifItem: { borderWidth: 1, borderRadius: RADIUS.sm, padding: 10, marginBottom: 8 },
  feedbackRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
});
