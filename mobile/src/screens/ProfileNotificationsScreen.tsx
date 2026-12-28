import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Bell, Shield, ShieldCheck, Trash2 } from 'lucide-react-native';
import { getStrings } from '../localization/index.ts';
import { buildPrivacyExportPayload, submitPrivacyOrAbuseRequest } from '../services/privacyService.ts';
import { getSupabaseClient } from '../services/supabaseClient.ts';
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
  const accountRole = useAppStore((s) => s.accountRole);
  const adminIdCode = useAppStore((s) => s.adminIdCode);
  const signInAdmin = useAppStore((s) => s.signInAdmin);
  const complaints = useAppStore((s) => s.complaints);
  const notifications = useAppStore((s) => s.notifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const signOut = useAppStore((s) => s.signOut);
  const wipeLocalCitizenData = useAppStore((s) => s.wipeLocalCitizenData);

  const t = getStrings(language);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [adminNameInput, setAdminNameInput] = useState('');
  const [adminIdInput, setAdminIdInput] = useState('');
  const [adminPassInput, setAdminPassInput] = useState('');
  const liveSupabaseReady = Boolean(getSupabaseClient());

  const handleActivateAdminId = async () => {
    const cleanId = adminIdInput.trim().toUpperCase();
    if (cleanId.length < 4) {
      setStatusMessage('Enter an Admin ID (e.g., ADM-MDU-01) at least 4 characters long.');
      return;
    }
    const client = getSupabaseClient();
    if (client) {
      const { data, error } = await client.auth.signInWithPassword({
        email: adminIdInput.trim(),
        password: adminPassInput,
      });
      if (error || !data.user) {
        setStatusMessage(error?.message ?? 'Supabase Admin authentication failed.');
        return;
      }
      const { data: roleRow } = await client
        .from('admin_users')
        .select('role, is_active')
        .eq('user_id', data.user.id)
        .eq('is_active', true)
        .single();
      if (!roleRow) {
        await client.auth.signOut();
        setStatusMessage('Denied: account is not registered in SQL admin_users.');
        return;
      }
      signInAdmin(cleanId, adminNameInput.trim() || 'Madurai Admin', data.user.id);
      setStatusMessage(`Admin mode active (${cleanId}). Open the Admin tab in bottom bar.`);
      return;
    }
    signInAdmin(cleanId, adminNameInput.trim() || 'Madurai Admin');
    setStatusMessage(`Admin ID ${cleanId} activated! Tap the Admin tab in the bottom navigation bar.`);
  };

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
          <ShieldCheck size={16} color={theme.teal} />
          <Text style={{ color: theme.textPrimary, fontWeight: '800', fontSize: 15 }}>
            {language === 'ta' ? 'செயலி நிர்வாகி ID (Admin Ops)' : 'In-App Admin ID Access'}
          </Text>
        </View>
        {accountRole === 'admin' ? (
          <View style={{ gap: 8 }}>
            <Text style={{ color: theme.teal, fontWeight: '700' }}>
              Active Admin ID: {adminIdCode} ({displayName})
            </Text>
            <CivicButton label="Exit Admin Mode" onPress={signOut} theme={theme} variant="outline" />
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            <Text style={{ color: theme.textSecondary, fontSize: 12.5 }}>
              {language === 'ta'
                ? 'GPS இன்றி மதுரையின் அனைத்துப் பகுதிகளையும் புகார்களையும் பார்க்க Admin ID உள்ளிடவும்.'
                : 'Enter or create an Admin ID to watch all Madurai localities & landmarks without GPS and verify civic reports.'}
            </Text>
            <TextInput
              value={adminNameInput}
              onChangeText={setAdminNameInput}
              placeholder="Admin Name (e.g., Madurai Civic Lead)"
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}
            />
            <TextInput
              value={adminIdInput}
              onChangeText={setAdminIdInput}
              placeholder={liveSupabaseReady ? 'Verified Admin Email' : 'Admin ID (e.g., ADM-MDU-01)'}
              placeholderTextColor={theme.textSecondary}
              style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}
            />
            {liveSupabaseReady && (
              <TextInput
                value={adminPassInput}
                onChangeText={setAdminPassInput}
                secureTextEntry
                placeholder="Admin Password"
                placeholderTextColor={theme.textSecondary}
                style={[styles.input, { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}
              />
            )}
            <CivicButton
              label={language === 'ta' ? 'Admin ID இயக்கு' : 'Create / Activate Admin ID'}
              onPress={handleActivateAdminId}
              theme={theme}
              variant="secondary"
            />
          </View>
        )}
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
  input: { borderWidth: 1, borderRadius: RADIUS.sm, paddingHorizontal: 11, paddingVertical: 9, fontSize: 13.5 },
  feedbackRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
});
