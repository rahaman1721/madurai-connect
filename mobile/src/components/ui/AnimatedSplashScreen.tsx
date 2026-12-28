import React, { useEffect, useRef } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { getStrings } from '../../localization/index.ts';
import type { ThemePalette } from '../../theme/tokens.ts';
import { RADIUS } from '../../theme/tokens.ts';
import type { LanguageCode } from '../../types/domain.ts';

export function AnimatedSplashScreen({
  theme,
  language,
  onComplete,
}: {
  theme: ThemePalette;
  language: LanguageCode;
  onComplete: () => void;
}) {
  const t = getStrings(language);

  const logoScale = useRef(new Animated.Value(0.78)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const pulseScale = useRef(new Animated.Value(0.9)).current;
  const pulseOpacity = useRef(new Animated.Value(0.55)).current;
  const textSlideY = useRef(new Animated.Value(18)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const containerOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let cancelled = false;

    const entrance = Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 450,
          useNativeDriver: false,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 70,
          useNativeDriver: false,
        }),
        Animated.timing(pulseScale, {
          toValue: 1.18,
          duration: 950,
          useNativeDriver: false,
        }),
        Animated.timing(pulseOpacity, {
          toValue: 0,
          duration: 950,
          useNativeDriver: false,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 420,
          useNativeDriver: false,
        }),
        Animated.timing(textSlideY, {
          toValue: 0,
          duration: 420,
          useNativeDriver: false,
        }),
      ]),
      Animated.delay(750),
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 320,
        useNativeDriver: false,
      }),
    ]);

    entrance.start(({ finished }) => {
      if (finished && !cancelled) {
        onComplete();
      }
    });

    return () => {
      cancelled = true;
      entrance.stop();
    };
  }, [
    containerOpacity,
    logoOpacity,
    logoScale,
    onComplete,
    pulseOpacity,
    pulseScale,
    textOpacity,
    textSlideY,
  ]);

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          backgroundColor: theme.background,
          opacity: containerOpacity,
        },
      ]}
    >
      <View style={styles.centerBox}>
        <View style={styles.logoStage}>
          <Animated.View
            style={[
              styles.pulseRing,
              {
                borderColor: theme.teal,
                opacity: pulseOpacity,
                transform: [{ scale: pulseScale }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.logoCard,
              {
                borderColor: theme.border,
                opacity: logoOpacity,
                transform: [{ scale: logoScale }],
              },
            ]}
          >
            <Image
              source={require('../../../assets/madurai-connect-logo.jpg')}
              style={styles.logoImg}
              resizeMode="contain"
              accessibilityLabel="Madurai Connect Startup Logo"
            />
          </Animated.View>
        </View>

        <Animated.View
          style={{
            alignItems: 'center',
            opacity: textOpacity,
            transform: [{ translateY: textSlideY }],
          }}
        >
          <Text style={[styles.title, { color: theme.primary }]}>{t.appName}</Text>
          <Text style={[styles.tagline, { color: theme.teal }]}>{t.tagline}</Text>

          <View
            style={[
              styles.badgeRow,
              {
                backgroundColor: theme.primarySoft,
                borderColor: theme.primary,
              },
            ]}
          >
            <ShieldCheck size={14} color={theme.primary} />
            <Text style={[styles.badgeText, { color: theme.primary }]}>{t.disclaimerBadge}</Text>
          </View>
        </Animated.View>
      </View>

      <Pressable onPress={onComplete} style={styles.skipBtn} accessibilityRole="button">
        <Text style={{ color: theme.textSecondary, fontSize: 12.5, fontWeight: '700' }}>
          {language === 'ta' ? 'தொடர தட்டவும் ->' : 'Tap to continue ->'}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  logoStage: {
    width: 250,
    height: 155,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  pulseRing: {
    position: 'absolute',
    width: 244,
    height: 146,
    borderRadius: RADIUS.lg,
    borderWidth: 2.5,
  },
  logoCard: {
    width: 236,
    height: 138,
    borderRadius: RADIUS.lg,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  tagline: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 4,
    textAlign: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
    marginTop: 18,
  },
  badgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  skipBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
});
