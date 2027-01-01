import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Flame } from 'lucide-react-native';
import type { ThemePalette } from '../theme/tokens.ts';
import type { ComplaintRecord } from '../types/domain.ts';
import { formatZoneHotspots } from '../utils/zoneHotspotFormatter.ts';

export function ZoneHeatmapCard({
  complaints,
  language,
  theme,
}: {
  complaints: ComplaintRecord[];
  language: 'en' | 'ta';
  theme: ThemePalette;
}) {
  const hotspots = useMemo(() => formatZoneHotspots(complaints, true), [complaints]);
  if (hotspots.length === 0) return null;

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.headerRow}>
        <Flame size={15} color={theme.accentOrange} />
        <Text style={[styles.title, { color: theme.textPrimary }]}>
          {language === 'ta' ? 'மதுரை மண்டல நிலுவை சுருக்கம்' : 'Madurai Zone Hotspot Overview'}
        </Text>
      </View>

      {hotspots.slice(0, 5).map((z) => {
        const badgeColor =
          z.severity === 'CRITICAL' ? theme.danger : z.severity === 'ELEVATED' ? theme.accentOrange : theme.teal;
        return (
          <View key={z.zoneNumber} style={[styles.zoneRow, { borderColor: theme.border }]}>
            <Text style={{ fontSize: 12, color: theme.textPrimary, flex: 1 }}>
              {language === 'ta' ? z.headlineTa : z.headlineEn}
            </Text>
            <Text style={{ fontSize: 11, fontWeight: '800', color: badgeColor }}>{z.severity}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
  },
  zoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 5,
    borderTopWidth: 1,
  },
});
