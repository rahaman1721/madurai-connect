import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BarChart3, PhoneCall, PlusCircle, ShieldCheck } from 'lucide-react-native';
import { VERIFIED_DEPARTMENTS } from '../data/verifiedMaduraiData.ts';
import { getStrings } from '../localization/index.ts';
import { useAppStore } from '../store/useAppStore.ts';
import type { ThemePalette } from '../theme/tokens.ts';
import { RADIUS, SPACING } from '../theme/tokens.ts';
import {
  CivicButton,
  CivicCard,
  EmergencyAlertStrip,
  IndependenceBanner,
  StatusChip,
} from '../components/ui/CivicUI.tsx';
import { CivicAnalyticsModal } from './CivicAnalyticsModal.tsx';
import { EmergencyQuickDialStrip } from '../components/EmergencyQuickDialStrip.tsx';

export function HomeDashboardScreen({
  theme,
  onStartReport,
  onOpenComplaints,
}: {
  theme: ThemePalette;
  onStartReport: () => void;
  onOpenComplaints: () => void;
}) {
  const language = useAppStore((s) => s.language);
  const complaints = useAppStore((s) => s.complaints);
  const drafts = useAppStore((s) => s.drafts);

  const t = getStrings(language);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);

  const nonSample = complaints.filter((c) => !c.isSample);
  const readyCount = nonSample.filter(
    (c) => c.status === 'ready_for_official_submission' || c.status === 'official_channel_opened',
  ).length;
  const userSubmittedCount = nonSample.filter((c) => c.status === 'submitted_user_confirmed').length;
  const verifiedCount = nonSample.filter(
    (c) =>
      c.status === 'acknowledged_verified' ||
      c.status === 'in_progress_verified' ||
      c.status === 'resolved_verified',
  ).length;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={styles.container}>
      <Text style={[styles.greeting, { color: theme.textPrimary }]}>{t.home.greeting}</Text>
      <Text style={[styles.badgeText, { color: theme.teal }]}>{t.disclaimerBadge}</Text>

      <IndependenceBanner text={t.disclaimerBanner} theme={theme} compact />
      <EmergencyAlertStrip text={t.home.emergencyStrip} theme={theme} />
      <EmergencyQuickDialStrip theme={theme} language={language} />

      <CivicCard theme={theme} style={{ borderColor: theme.primary, backgroundColor: theme.primarySoft }}>
        <View style={styles.ctaHeader}>
          <PlusCircle size={22} color={theme.primary} />
          <Text style={[styles.ctaTitle, { color: theme.primary }]}>{t.home.quickReportCta}</Text>
        </View>
        <Text style={[styles.ctaSub, { color: theme.textSecondary }]}>{t.home.quickReportSub}</Text>
        <CivicButton label={t.home.quickReportCta} onPress={onStartReport} theme={theme} />
      </CivicCard>

      <View style={styles.statsRow}>
        <Pressable
          onPress={onOpenComplaints}
          style={[styles.statTile, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Text style={[styles.statNum, { color: theme.primary }]}>{readyCount}</Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{t.home.summarySaved}</Text>
        </Pressable>
        <Pressable
          onPress={onOpenComplaints}
          style={[styles.statTile, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Text style={[styles.statNum, { color: theme.accentOrange }]}>{userSubmittedCount}</Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{t.home.summaryUserSubmitted}</Text>
        </Pressable>
        <Pressable
          onPress={onOpenComplaints}
          style={[styles.statTile, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Text style={[styles.statNum, { color: theme.teal }]}>{verifiedCount}</Text>
          <Text style={[styles.statLabel, { color: theme.textSecondary }]}>{t.home.summaryVerified}</Text>
        </Pressable>
      </View>

      <Pressable
        onPress={() => setAnalyticsOpen(true)}
        style={[
          styles.miniBtn,
          {
            borderColor: theme.primary,
            backgroundColor: theme.surface,
            alignSelf: 'flex-start',
            marginBottom: SPACING.md,
          },
        ]}
      >
        <BarChart3 size={14} color={theme.primary} />
        <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 12.5 }}>
          {language === 'ta' ? 'மதுரைப் புகார் பகுப்பாய்வு & CSV' : 'City Breakdown & Export CSV'}
        </Text>
      </Pressable>

      {drafts.length > 0 && (
        <CivicCard theme={theme} style={{ borderColor: theme.warning }}>
          <Text style={{ color: theme.warning, fontWeight: '700' }}>
            {t.home.offlineDraftsPending}: {drafts.length}
          </Text>
          <Text style={{ color: theme.textSecondary, fontSize: 12.5, marginTop: 4 }}>
            Open Complaints -&gt; Offline Drafts to sync or resume when ready.
          </Text>
        </CivicCard>
      )}

      <Text style={[styles.sectionHeader, { color: theme.textPrimary }]}>
        {t.home.verifiedPortalsTitle}
      </Text>

      {VERIFIED_DEPARTMENTS.map((dept) => (
        <CivicCard key={dept.id} theme={theme}>
          <View style={styles.deptTopRow}>
            <Text style={[styles.deptTitle, { color: theme.textPrimary }]}>
              {language === 'ta' ? dept.nameTa : dept.nameEn}
            </Text>
            <StatusChip label={dept.shortCode} toneColor={theme.teal} bgColor={theme.tealSoft} />
          </View>
          <Text style={[styles.deptDesc, { color: theme.textSecondary }]}>
            {language === 'ta' ? dept.descriptionTa : dept.descriptionEn}
          </Text>
          <View style={styles.verifiedRow}>
            <ShieldCheck size={14} color={theme.teal} />
            <Text style={{ color: theme.textSecondary, fontSize: 11.5 }}>
              Verified {dept.lastVerifiedDate}
            </Text>
          </View>
          <View style={styles.actionRow}>
            {dept.helplineNumber && (
              <Pressable
                onPress={() => Linking.openURL(`tel:${dept.helplineNumber}`)}
                style={[styles.miniBtn, { borderColor: theme.teal, backgroundColor: theme.tealSoft }]}
              >
                <PhoneCall size={13} color={theme.teal} />
                <Text style={{ color: theme.teal, fontWeight: '700', fontSize: 12 }}>
                  {dept.helplineNumber}
                </Text>
              </Pressable>
            )}
            {dept.officialPortalUrl && (
              <Pressable
                onPress={() => Linking.openURL(dept.officialPortalUrl!)}
                style={[styles.miniBtn, { borderColor: theme.primary, backgroundColor: theme.primarySoft }]}
              >
                <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 12 }}>
                  Portal -&gt;
                </Text>
              </Pressable>
            )}
          </View>
        </CivicCard>
      ))}
      <CivicAnalyticsModal
        visible={analyticsOpen}
        theme={theme}
        onClose={() => setAnalyticsOpen(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: SPACING.md,
    paddingBottom: 40,
  },
  greeting: {
    fontSize: 22,
    fontWeight: '800',
  },
  badgeText: {
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 2,
    marginBottom: 10,
  },
  ctaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  ctaTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  ctaSub: {
    fontSize: 12.5,
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: SPACING.md,
  },
  statTile: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: 10,
    alignItems: 'center',
  },
  statNum: {
    fontSize: 20,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 2,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 10,
    marginTop: 4,
  },
  deptTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  deptTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  deptDesc: {
    fontSize: 12.5,
    lineHeight: 18,
    marginTop: 6,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  miniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
});
