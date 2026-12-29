import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { BarChart3 } from 'lucide-react-native';
import { CIVIC_CATEGORIES } from '../data/verifiedMaduraiData.ts';
import { getStrings } from '../localization/index.ts';
import { useAppStore } from '../store/useAppStore.ts';
import type { ThemePalette } from '../theme/tokens.ts';
import { RADIUS, SPACING } from '../theme/tokens.ts';
import { buildSanitizedCivicCsv, computeCivicAnalytics } from '../utils/civicAnalytics.ts';
import { CivicButton, CivicCard, StatusChip } from '../components/ui/CivicUI.tsx';

export function CivicAnalyticsModal({
  visible,
  theme,
  onClose,
}: {
  visible: boolean;
  theme: ThemePalette;
  onClose: () => void;
}) {
  const language = useAppStore((s) => s.language);
  const complaints = useAppStore((s) => s.complaints);
  const t = getStrings(language);

  const [includeSamples, setIncludeSamples] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const summary = useMemo(
    () => computeCivicAnalytics(complaints, CIVIC_CATEGORIES, includeSamples),
    [complaints, includeSamples],
  );

  const handleCopyCsv = async () => {
    const dataset = includeSamples ? complaints : complaints.filter((c) => !c.isSample);
    const csv = buildSanitizedCivicCsv(dataset);
    await Clipboard.setStringAsync(csv);
    setExportNotice(
      language === 'ta'
        ? `${dataset.length} புகார்களின் CSV தரவு நகலெடுக்கப்பட்டது.`
        : `Copied formula-safe CSV for ${dataset.length} civic record(s) to clipboard.`,
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <ScrollView style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
            <BarChart3 size={20} color={theme.primary} />
            <Text style={[styles.heading, { color: theme.textPrimary }]}>
              {language === 'ta' ? 'மதுரை புகார் பகுப்பாய்வு' : 'Madurai Civic Breakdown'}
            </Text>
          </View>
          <CivicButton label={language === 'ta' ? 'மூடு' : 'Close'} onPress={onClose} theme={theme} variant="outline" />
        </View>

        <CivicCard theme={theme}>
          <View style={styles.switchRow}>
            <Switch value={includeSamples} onValueChange={setIncludeSamples} />
            <Text style={{ flex: 1, color: theme.textSecondary, fontSize: 12.5 }}>
              {language === 'ta'
                ? 'மாதிரி வரைபட புகார்களையும் கணக்கில் சேர் (Sample Preview Data)'
                : 'Include clearly labeled Sample Map records in breakdown preview'}
            </Text>
          </View>

          <View style={styles.kpiRow}>
            <View style={[styles.kpiTile, { borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}>
              <Text style={[styles.kpiVal, { color: theme.primary }]}>{summary.totalTracked}</Text>
              <Text style={{ color: theme.textSecondary, fontSize: 11.5 }}>Tracked</Text>
            </View>
            <View style={[styles.kpiTile, { borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}>
              <Text style={[styles.kpiVal, { color: theme.teal }]}>{summary.resolvedCount}</Text>
              <Text style={{ color: theme.textSecondary, fontSize: 11.5 }}>Resolved</Text>
            </View>
            <View style={[styles.kpiTile, { borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}>
              <Text style={[styles.kpiVal, { color: theme.accentOrange }]}>{summary.resolutionRatePct}%</Text>
              <Text style={{ color: theme.textSecondary, fontSize: 11.5 }}>Rate</Text>
            </View>
          </View>
        </CivicCard>

        <CivicCard theme={theme}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            {language === 'ta' ? 'பிரிவு வாரியான புகார்கள்' : 'Issues by Civic Category'}
          </Text>
          {summary.categoryBreakdown.map((item) => (
            <View key={item.categoryId} style={{ marginBottom: 10 }}>
              <View style={styles.barLabelRow}>
                <Text style={{ color: theme.textPrimary, fontSize: 12.5, fontWeight: '600', flex: 1 }}>
                  {language === 'ta' ? item.labelTa : item.labelEn}
                </Text>
                <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '700' }}>
                  {item.count} ({item.percentage}%)
                </Text>
              </View>
              <View style={[styles.barTrack, { backgroundColor: theme.border }]}>
                <View
                  style={[
                    styles.barFill,
                    {
                      backgroundColor: theme.teal,
                      width: `${Math.max(item.percentage, item.count > 0 ? 6 : 0)}%`,
                    },
                  ]}
                />
              </View>
            </View>
          ))}
        </CivicCard>

        <CivicCard theme={theme}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
            {language === 'ta' ? 'முதன்மை மதுரைப் பகுதிகள்' : 'Active Madurai Localities'}
          </Text>
          {summary.topLocalities.length === 0 ? (
            <Text style={{ color: theme.textSecondary, fontSize: 12.5 }}>
              {t.complaints.emptyTitle}
            </Text>
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {summary.topLocalities.map((loc) => (
                <StatusChip
                  key={loc.localityName}
                  label={`${loc.localityName}: ${loc.count}`}
                  toneColor={theme.primary}
                  bgColor={theme.primarySoft}
                />
              ))}
            </View>
          )}
        </CivicCard>

        <CivicButton
          label={language === 'ta' ? 'CSV அறிக்கையை நகலெடு' : 'Copy Sanitized CSV Report'}
          onPress={handleCopyCsv}
          theme={theme}
          variant="secondary"
        />
        {exportNotice && (
          <Text style={{ color: theme.teal, fontWeight: '700', marginTop: 8, textAlign: 'center' }}>
            {exportNotice}
          </Text>
        )}
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: 48 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  heading: { fontSize: 18.5, fontWeight: '800' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  kpiRow: { flexDirection: 'row', gap: 8 },
  kpiTile: { flex: 1, borderWidth: 1, borderRadius: RADIUS.sm, padding: 10, alignItems: 'center' },
  kpiVal: { fontSize: 20, fontWeight: '800' },
  sectionTitle: { fontSize: 14.5, fontWeight: '800', marginBottom: 10 },
  barLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  barTrack: { height: 7, borderRadius: 999, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 999 },
});
