import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { getStrings } from '../localization/index.ts';
import { getSupabaseClient, isDevAuthBypassAllowed } from '../services/supabaseClient.ts';
import { useAppStore } from '../store/useAppStore.ts';
import type { ThemePalette } from '../theme/tokens.ts';
import { RADIUS, SPACING } from '../theme/tokens.ts';
import { CivicButton, CivicCard, IndependenceBanner } from '../components/ui/CivicUI.tsx';

export function OnboardingAuthScreen({ theme }: { theme: ThemePalette }) {
  const language = useAppStore((s) => s.language);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const signInUser = useAppStore((s) => s.signInUser);
  const enterGuestPreview = useAppStore((s) => s.enterGuestPreview);

  const t = getStrings(language);
  const devBypassAllowed = isDevAuthBypassAllowed();

  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSendOtp = async () => {
    const cleaned = phone.replace(/[^\d+]/g, '');
    if (cleaned.length < 10) {
      setStatusMessage('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    const formatted = cleaned.startsWith('+') ? cleaned : `+91${cleaned.slice(-10)}`;
    const client = getSupabaseClient();
    if (!client) {
      setStatusMessage(
        'Live Supabase Auth is not configured in .env yet. Configure EXPO_PUBLIC_SUPABASE_URL or browse in public preview mode.',
      );
      return;
    }
    setBusy(true);
    const { error } = await client.auth.signInWithOtp({ phone: formatted });
    setBusy(false);
    if (error) {
      setStatusMessage(error.message);
      return;
    }
    setOtpSent(true);
    setStatusMessage(`OTP requested for ${formatted.slice(0, 6)}****${formatted.slice(-2)}.`);
  };

  const handleVerifyOtp = async () => {
    const client = getSupabaseClient();
    if (!client) return;
    const cleaned = phone.replace(/[^\d+]/g, '');
    const formatted = cleaned.startsWith('+') ? cleaned : `+91${cleaned.slice(-10)}`;
    setBusy(true);
    const { data, error } = await client.auth.verifyOtp({
      phone: formatted,
      token: otp.trim(),
      type: 'sms',
    });
    setBusy(false);
    if (error || !data.user) {
      setStatusMessage(error?.message ?? 'Invalid or expired OTP.');
      return;
    }
    signInUser(data.user.id, `${formatted.slice(0, 5)}****${formatted.slice(-2)}`);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.heroHeader}>
        <Image
          source={require('../../assets/madurai-connect-logo.jpg')}
          style={styles.logoHero}
          resizeMode="contain"
          accessibilityLabel="Madurai Connect Logo"
        />
        <Text style={[styles.brandTitle, { color: theme.primary }]}>{t.appName}</Text>
        <Text style={[styles.tagline, { color: theme.teal }]}>{t.tagline}</Text>
      </View>

      <IndependenceBanner text={t.disclaimerBanner} theme={theme} />

      <CivicCard theme={theme}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          {t.onboarding.chooseLanguage}
        </Text>
        <View style={styles.rowGap}>
          <Pressable
            onPress={() => setLanguage('en')}
            style={[
              styles.langPill,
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
              styles.langPill,
              {
                borderColor: language === 'ta' ? theme.primary : theme.border,
                backgroundColor: language === 'ta' ? theme.primarySoft : theme.surfaceElevated,
              },
            ]}
          >
            <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>தமிழ் (Tamil)</Text>
          </Pressable>
        </View>

        <Text style={[styles.subtitle, { color: theme.textSecondary, marginTop: 12 }]}>
          {t.onboarding.permissionsTitle}: {t.onboarding.permissionsBody}
        </Text>
      </CivicCard>

      <CivicCard theme={theme}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
          {t.onboarding.authTitle}
        </Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          {t.onboarding.authSubtitle}
        </Text>

        <Text style={[styles.inputLabel, { color: theme.textPrimary }]}>
          {t.onboarding.phoneLabel}
        </Text>
        <TextInput
          value={phone}
          onChangeText={setPhone}
          placeholder={t.onboarding.phonePlaceholder}
          placeholderTextColor={theme.textSecondary}
          keyboardType="phone-pad"
          style={[
            styles.input,
            {
              color: theme.textPrimary,
              borderColor: theme.border,
              backgroundColor: theme.surfaceElevated,
            },
          ]}
        />

        {!otpSent ? (
          <CivicButton
            label={busy ? '...' : t.onboarding.sendOtp}
            onPress={handleSendOtp}
            theme={theme}
            disabled={busy}
          />
        ) : (
          <View>
            <Text style={[styles.inputLabel, { color: theme.textPrimary }]}>
              {t.onboarding.otpLabel}
            </Text>
            <TextInput
              value={otp}
              onChangeText={setOtp}
              placeholder="123456"
              placeholderTextColor={theme.textSecondary}
              keyboardType="number-pad"
              maxLength={6}
              style={[
                styles.input,
                {
                  color: theme.textPrimary,
                  borderColor: theme.border,
                  backgroundColor: theme.surfaceElevated,
                },
              ]}
            />
            <CivicButton
              label={busy ? '...' : t.onboarding.verifyOtp}
              onPress={handleVerifyOtp}
              theme={theme}
              variant="secondary"
              disabled={busy}
            />
          </View>
        )}

        {statusMessage && (
          <Text style={[styles.statusText, { color: theme.accentOrange }]}>{statusMessage}</Text>
        )}

        {devBypassAllowed && (
          <View style={styles.devBox}>
            <Text style={[styles.devLabel, { color: theme.warning }]}>
              {t.onboarding.devSignInNotice}
            </Text>
            <CivicButton
              label={t.onboarding.devSignInBtn}
              onPress={() => signInUser('dev-citizen-madurai', '+91 **** DEV')}
              theme={theme}
              variant="outline"
            />
          </View>
        )}
      </CivicCard>

      <CivicButton
        label={t.onboarding.guestPreviewBtn}
        onPress={enterGuestPreview}
        theme={theme}
        variant="secondary"
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: SPACING.lg,
    paddingBottom: 48,
  },
  heroHeader: {
    marginBottom: SPACING.md,
    alignItems: 'center',
  },
  logoHero: {
    width: 240,
    height: 120,
    borderRadius: RADIUS.md,
    backgroundColor: '#FFFFFF',
    marginBottom: 8,
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '800',
  },
  tagline: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: 10,
  },
  rowGap: {
    flexDirection: 'row',
    gap: 10,
  },
  langPill: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    marginBottom: 12,
  },
  statusText: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '600',
  },
  devBox: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#CBD5E1',
  },
  devLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
});
