import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MapPin, ShieldCheck } from 'lucide-react-native';
import { CIVIC_CATEGORIES } from '../data/verifiedMaduraiData.ts';
import { getStrings } from '../localization/index.ts';
import { isSupabaseConfigured } from '../services/supabaseClient.ts';
import { useAppStore } from '../store/useAppStore.ts';
import type { ThemePalette } from '../theme/tokens.ts';
import { RADIUS, SPACING } from '../theme/tokens.ts';
import { CivicCard, IndependenceBanner, StatusChip } from '../components/ui/CivicUI.tsx';

export function CivicMapScreen({ theme }: { theme: ThemePalette }) {
  const language = useAppStore((s) => s.language);
  const complaints = useAppStore((s) => s.complaints);
  const t = getStrings(language);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const liveConnected = isSupabaseConfigured();

  const publicIssues = useMemo(() => {
    return complaints.filter(
      (c) =>
        c.isPublicMapVisible &&
        c.status !== 'draft' &&
        (selectedCategory === 'all' || c.categoryId === selectedCategory),
    );
  }, [complaints, selectedCategory]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={styles.container}>
      <Text style={[styles.heading, { color: theme.textPrimary }]}>{t.map.title}</Text>
      <IndependenceBanner text={t.map.privacyNotice} theme={theme} compact />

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

      {publicIssues.map((issue) => (
        <CivicCard key={issue.id} theme={theme}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <MapPin size={15} color={theme.primary} />
              <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 12.5 }}>
                {issue.localityName}
              </Text>
            </View>
            <StatusChip
              label={issue.isSample ? 'SAMPLE DATA' : t.statuses[issue.status]}
              toneColor={issue.isSample ? theme.warning : theme.teal}
              bgColor={issue.isSample ? theme.accentOrangeSoft : theme.tealSoft}
            />
          </View>

          <Text style={[styles.issueTitle, { color: theme.textPrimary }]}>{issue.title}</Text>
          <Text style={{ color: theme.textSecondary, fontSize: 12.5, marginTop: 4 }}>{issue.description}</Text>

          <View style={styles.geoFooter}>
            <ShieldCheck size={13} color={theme.teal} />
            <Text style={{ color: theme.textSecondary, fontSize: 11.5 }}>
              Snapped ~330m Public Grid:{' '}
              {issue.publicLatitude !== null && issue.publicLongitude !== null
                ? `${issue.publicLatitude.toFixed(3)}, ${issue.publicLongitude.toFixed(3)}`
                : 'Area centroid only'}
            </Text>
          </View>
        </CivicCard>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: 40 },
  heading: { fontSize: 21, fontWeight: '800', marginBottom: 10 },
  filterRow: { flexDirection: 'row', gap: 8 },
  filterPill: { borderWidth: 1, borderRadius: RADIUS.pill, paddingHorizontal: 14, paddingVertical: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  issueTitle: { fontSize: 14.5, fontWeight: '700', marginTop: 8 },
  geoFooter: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
});
