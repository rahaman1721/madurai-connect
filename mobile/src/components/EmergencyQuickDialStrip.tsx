import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PhoneCall } from 'lucide-react-native';
import type { ThemePalette } from '../theme/tokens.ts';
import { RADIUS, SPACING } from '../theme/tokens.ts';
import type { LanguageCode } from '../types/domain.ts';
import { ALLOWED_CIVIC_HELPLINES, buildVerifiedHelplineTelUri } from '../utils/emergencyDialer.ts';

export function EmergencyQuickDialStrip({
  theme,
  language,
}: {
  theme: ThemePalette;
  language: LanguageCode;
}) {
  return (
    <View style={{ marginBottom: SPACING.md }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.row}>
          {ALLOWED_CIVIC_HELPLINES.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`Call ${item.labelEn} ${item.digits}`}
              onPress={() => Linking.openURL(buildVerifiedHelplineTelUri(item.digits))}
              style={[
                styles.chip,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.teal,
                },
              ]}
            >
              <PhoneCall size={13} color={theme.teal} />
              <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 12 }}>
                {language === 'ta' ? item.labelTa : item.labelEn}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
});
