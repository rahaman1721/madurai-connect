import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { AlertTriangle, ShieldAlert } from 'lucide-react-native';
import type { ThemePalette } from '../../theme/tokens.ts';
import { RADIUS, SPACING } from '../../theme/tokens.ts';

export function CivicCard({
  children,
  theme,
  style,
}: {
  children: React.ReactNode;
  theme: ThemePalette;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function CivicButton({
  label,
  onPress,
  theme,
  variant = 'primary',
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  theme: ThemePalette;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  disabled?: boolean;
}) {
  const bg =
    variant === 'primary'
      ? theme.primary
      : variant === 'secondary'
        ? theme.teal
        : variant === 'danger'
          ? theme.danger
          : 'transparent';
  const textColor = variant === 'outline' ? theme.primary : '#FFFFFF';
  const borderColor = variant === 'outline' ? theme.primary : bg;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: 1,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
        },
      ]}
    >
      <Text style={[styles.buttonText, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

export function IndependenceBanner({
  text,
  theme,
  compact = false,
}: {
  text: string;
  theme: ThemePalette;
  compact?: boolean;
}) {
  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: theme.primarySoft,
          borderColor: theme.primary,
          paddingVertical: compact ? 8 : 12,
        },
      ]}
    >
      <ShieldAlert size={16} color={theme.primary} />
      <Text style={[styles.bannerText, { color: theme.textPrimary }]}>{text}</Text>
    </View>
  );
}

export function EmergencyAlertStrip({
  text,
  theme,
}: {
  text: string;
  theme: ThemePalette;
}) {
  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: theme.dangerSoft,
          borderColor: theme.danger,
        },
      ]}
    >
      <AlertTriangle size={16} color={theme.danger} />
      <Text style={[styles.bannerText, { color: theme.danger, fontWeight: '600' }]}>{text}</Text>
    </View>
  );
}

export function StatusChip({
  label,
  toneColor,
  bgColor,
}: {
  label: string;
  toneColor: string;
  bgColor: string;
}) {
  return (
    <View style={[styles.chip, { backgroundColor: bgColor, borderColor: toneColor }]}>
      <Text style={[styles.chipText, { color: toneColor }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  button: {
    minHeight: 46,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    marginBottom: SPACING.md,
  },
  bannerText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  chip: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});
