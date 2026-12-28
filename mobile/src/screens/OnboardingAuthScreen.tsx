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
  const signInAdmin = useAppStore((s) => s.signInAdmin);
  const enterGuestPreview = useAppStore((s) => s.enterGuestPreview);

  const t = getStrings(language);
  const devBypassAllowed = isDevAuthBypassAllowed();

  const [authTab, setAuthTab] = useState<'citizen' | 'admin'>('citizen');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [adminIdInput, setAdminIdInput] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const liveSupabaseReady = Boolean(getSupabaseClient());

  const formatPhone = (raw: string) => {
    const cleaned = raw.replace(/[^\d+]/g, '');
    if (cleaned.length < 10) return null;
    return cleaned.startsWith('+') ? cleaned : `+91${cleaned.slice(-10)}`;
  };

  const handleCitizenLocalOrLiveSignIn = async () => {
    const formatted = formatPhone(phone);
    if (!formatted) {
      setStatusMessage(
        language === 'ta'
          ? 'சரியான 10 இலக்க கைபேசி எண்ணை உள்ளிடவும்.'
          : 'Please enter a valid 10-digit Indian mobile number.',
      );
      return;
    }

    const client = getSupabaseClient();
    if (!client) {
      // Clear local preview session when Supabase backend keys aren't provisioned yet.
      const cleanName = displayName.trim() || 'Madurai Citizen';
      const masked = `${formatted.slice(0, 6)}****${formatted.slice(-2)}`;
      const localId = `citizen-${formatted.slice(-6)}`;
      signInUser(localId, masked, cleanName);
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
    const formatted = formatPhone(phone);
    if (!client || !formatted) return;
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
    signInUser(
      data.user.id,
      `${formatted.slice(0, 5)}****${formatted.slice(-2)}`,
      displayName.trim() || 'Madurai Citizen',
    );
  };

  const handleAdminIdAccess = async () => {
    const cleanAdminId = adminIdInput.trim().toUpperCase();
    if (cleanAdminId.length < 4) {
      setStatusMessage(
        language === 'ta'
          ? 'குறைந்தது 4 எழுத்துக்கள் கொண்ட Admin ID உள்ளிடவும் (எ.கா. ADM-MDU-01).'
          : 'Enter an Admin ID (at least 4 characters, e.g., ADM-MDU-01).',
      );
      return;
    }

    const client = getSupabaseClient();
    if (client) {
      if (!adminIdInput.includes('@') || !adminPassword) {
        setStatusMessage('With live Supabase connected, sign in with your admin email & password verified in SQL admin_users.');
        return;
      }
      setBusy(true);
      const { data, error } = await client.auth.signInWithPassword({
        email: adminIdInput.trim(),
        password: adminPassword,
      });
      if (error || !data.user) {
        setBusy(false);
        setStatusMessage(error?.message ?? 'Admin login failed.');
        return;
      }
      const { data: roleRow, error: roleErr } = await client
        .from('admin_users')
        .select('role, is_active')
        .eq('user_id', data.user.id)
        .eq('is_active', true)
        .single();
      setBusy(false);
      if (roleErr || !roleRow) {
        await client.auth.signOut();
        setStatusMessage('Access denied: not registered as an active admin in Supabase admin_users.');
        return;
      }
      signInAdmin(cleanAdminId, displayName.trim() || 'Madurai Admin', data.user.id);
      return;
    }

    // Local preview admin ID creation/login when Supabase isn't connected yet.
    signInAdmin(cleanAdminId, displayName.trim() || 'Madurai Admin');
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
        <View style={[styles.rowGap, { marginBottom: 12 }]}>
          <Pressable
            onPress={() => {
              setAuthTab('citizen');
              setStatusMessage(null);
            }}
            style={[
              styles.langPill,
              {
                borderColor: authTab === 'citizen' ? theme.primary : theme.border,
                backgroundColor: authTab === 'citizen' ? theme.primary : theme.surfaceElevated,
              },
            ]}
          >
            <Text style={{ color: authTab === 'citizen' ? '#FFFFFF' : theme.textPrimary, fontWeight: '700' }}>
              {language === 'ta' ? 'குடிமகன் உள்நுழைவு' : 'Citizen Sign-In'}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setAuthTab('admin');
              setStatusMessage(null);
            }}
            style={[
              styles.langPill,
              {
                borderColor: authTab === 'admin' ? theme.teal : theme.border,
                backgroundColor: authTab === 'admin' ? theme.teal : theme.surfaceElevated,
              },
            ]}
          >
            <Text style={{ color: authTab === 'admin' ? '#FFFFFF' : theme.textPrimary, fontWeight: '700' }}>
              {language === 'ta' ? 'நிர்வாகி ID (Admin)' : 'Create / Use Admin ID'}
            </Text>
          </Pressable>
        </View>

        {authTab === 'citizen' ? (
          <>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
              {t.onboarding.authTitle}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {liveSupabaseReady
                ? t.onboarding.authSubtitle
                : language === 'ta'
                  ? 'உங்கள் பெயர் மற்றும் கைபேசி எண்ணுடன் குடிமகன் உள்நுழைவு (உள்ளூர் முன்னோட்ட முறை — Supabase இணைக்கப்படும்போது நேரடி OTP இயங்கும்).'
                  : 'Sign in with your name & mobile number to personalize and track civic issues (Local preview session until live Supabase OTP keys are connected).'}
            </Text>

            <Text style={[styles.inputLabel, { color: theme.textPrimary }]}>
              {language === 'ta' ? 'உங்கள் பெயர்' : 'Your Name'}
            </Text>
            <TextInput
              value={displayName}
              onChangeText={setDisplayName}
              placeholder={language === 'ta' ? 'எ.கா. கார்த்திக்' : 'e.g., Karthik M'}
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.input,
                {
                  color: theme.textPrimary,
                  borderColor: theme.border,
                  backgroundColor: theme.surfaceElevated,
                },
              ]}
            />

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
                label={
                  busy
                    ? '...'
                    : liveSupabaseReady
                      ? t.onboarding.sendOtp
                      : language === 'ta'
                        ? 'குடிமகனாக உள்நுழைக'
                        : 'Sign In as Citizen'
                }
                onPress={handleCitizenLocalOrLiveSignIn}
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
          </>
        ) : (
          <>
            <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
              {language === 'ta' ? 'செயலி நிர்வாகி ID உருவாக்கம் / உள்நுழைவு' : 'In-App Admin ID Access'}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {liveSupabaseReady
                ? 'Sign in with an admin email verified in SQL admin_users to watch all Madurai localities & verify reports.'
                : language === 'ta'
                  ? 'GPS இன்றி மதுரையின் அனைத்துப் பகுதிகளையும் புகார் படங்களையும் கண்காணிக்க நிர்வாகி ID உருவாக்கி நுழையவும் (உள்ளூர் நிர்வாக முறை).'
                  : 'Create or enter an Admin ID to watch all Madurai localities & landmarks without GPS and verify citizen reports.'}
            </Text>

            <Text style={[styles.inputLabel, { color: theme.textPrimary }]}>
              {language === 'ta' ? 'நிர்வாகி பெயர்' : 'Admin Name'}
            </Text>
            <TextInput
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="e.g., Madurai Civic Coordinator"
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.input,
                {
                  color: theme.textPrimary,
                  borderColor: theme.border,
                  backgroundColor: theme.surfaceElevated,
                },
              ]}
            />

            <Text style={[styles.inputLabel, { color: theme.textPrimary }]}>
              {liveSupabaseReady ? 'Verified Admin Email' : 'Admin ID (e.g., ADM-MDU-01)'}
            </Text>
            <TextInput
              value={adminIdInput}
              onChangeText={setAdminIdInput}
              placeholder={liveSupabaseReady ? 'admin@maduraiconnect.org' : 'ADM-MDU-01'}
              placeholderTextColor={theme.textSecondary}
              autoCapitalize={liveSupabaseReady ? 'none' : 'characters'}
              style={[
                styles.input,
                {
                  color: theme.textPrimary,
                  borderColor: theme.border,
                  backgroundColor: theme.surfaceElevated,
                },
              ]}
            />

            {liveSupabaseReady && (
              <>
                <Text style={[styles.inputLabel, { color: theme.textPrimary }]}>Password</Text>
                <TextInput
                  value={adminPassword}
                  onChangeText={setAdminPassword}
                  secureTextEntry
                  placeholder="Admin password"
                  placeholderTextColor={theme.textSecondary}
                  style={[
                    styles.input,
                    {
                      color: theme.textPrimary,
                      borderColor: theme.border,
                      backgroundColor: theme.surfaceElevated,
                    },
                  ]}
                />
              </>
            )}

            <CivicButton
              label={
                busy
                  ? '...'
                  : language === 'ta'
                    ? 'Admin ID உடன் நுழைக'
                    : 'Enter In-App Admin Operations'
              }
              onPress={handleAdminIdAccess}
              theme={theme}
              variant="secondary"
              disabled={busy}
            />
          </>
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
