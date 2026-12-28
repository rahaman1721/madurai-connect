import React, { useEffect, useState } from 'react';
import { Pressable, SafeAreaView, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { ClipboardList, FilePlus2, Home, Map, UserCheck } from 'lucide-react-native';
import { getStrings } from './localization/index.ts';
import { CivicMapScreen } from './screens/CivicMapScreen.tsx';
import { DepartmentRoutingModal } from './screens/DepartmentRoutingModal.tsx';
import { HomeDashboardScreen } from './screens/HomeDashboardScreen.tsx';
import { MyComplaintsScreen } from './screens/MyComplaintsScreen.tsx';
import { OnboardingAuthScreen } from './screens/OnboardingAuthScreen.tsx';
import { ProfileNotificationsScreen } from './screens/ProfileNotificationsScreen.tsx';
import { ReportComplaintScreen } from './screens/ReportComplaintScreen.tsx';
import { useAppStore } from './store/useAppStore.ts';
import { DARK_THEME, LIGHT_THEME } from './theme/tokens.ts';
import type { ComplaintRecord } from './types/domain.ts';

type TabKey = 'home' | 'report' | 'complaints' | 'map' | 'profile';

export default function App() {
  const systemScheme = useColorScheme();
  const hasCompletedOnboarding = useAppStore((s) => s.hasCompletedOnboarding);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const isGuestPreview = useAppStore((s) => s.isGuestPreview);
  const language = useAppStore((s) => s.language);
  const themePreference = useAppStore((s) => s.themePreference);
  const loadDrafts = useAppStore((s) => s.loadDrafts);

  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [routingComplaint, setRoutingComplaint] = useState<ComplaintRecord | null>(null);

  useEffect(() => {
    void loadDrafts();
  }, [loadDrafts]);

  const effectiveDark =
    themePreference === 'dark' || (themePreference === 'system' && systemScheme === 'dark');
  const theme = effectiveDark ? DARK_THEME : LIGHT_THEME;
  const t = getStrings(language);

  const showMainShell = hasCompletedOnboarding && (isAuthenticated || isGuestPreview);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <StatusBar style={effectiveDark ? 'light' : 'dark'} />
      {!showMainShell ? (
        <OnboardingAuthScreen theme={theme} />
      ) : (
        <View style={styles.shell}>
          <View style={[styles.topHeader, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
            <Text style={[styles.headerBrand, { color: theme.primary }]}>{t.appName}</Text>
            <Pressable
              onPress={() => useAppStore.getState().setLanguage(language === 'en' ? 'ta' : 'en')}
              style={[styles.langSwitchBtn, { borderColor: theme.primary, backgroundColor: theme.primarySoft }]}
            >
              <Text style={{ color: theme.primary, fontWeight: '800', fontSize: 12 }}>
                {language === 'en' ? 'தமிழ்' : 'EN'}
              </Text>
            </Pressable>
          </View>

          <View style={styles.content}>
            {activeTab === 'home' && (
              <HomeDashboardScreen
                theme={theme}
                onStartReport={() => setActiveTab('report')}
                onOpenComplaints={() => setActiveTab('complaints')}
              />
            )}
            {activeTab === 'report' && (
              <ReportComplaintScreen
                theme={theme}
                onCreatedAndOpenRouting={(record) => {
                  setRoutingComplaint(record);
                  setActiveTab('complaints');
                }}
              />
            )}
            {activeTab === 'complaints' && (
              <MyComplaintsScreen theme={theme} onOpenRouting={(record) => setRoutingComplaint(record)} />
            )}
            {activeTab === 'map' && <CivicMapScreen theme={theme} />}
            {activeTab === 'profile' && <ProfileNotificationsScreen theme={theme} />}
          </View>

          <View style={[styles.tabBar, { backgroundColor: theme.tabBarBg, borderTopColor: theme.border }]}>
            {(
              [
                { key: 'home', label: t.tabs.home, Icon: Home },
                { key: 'report', label: t.tabs.report, Icon: FilePlus2 },
                { key: 'complaints', label: t.tabs.complaints, Icon: ClipboardList },
                { key: 'map', label: t.tabs.map, Icon: Map },
                { key: 'profile', label: t.tabs.profile, Icon: UserCheck },
              ] as const
            ).map(({ key, label, Icon }) => {
              const active = activeTab === key;
              return (
                <Pressable key={key} onPress={() => setActiveTab(key)} style={styles.tabItem}>
                  <Icon size={20} color={active ? theme.primary : theme.textSecondary} />
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: active ? '800' : '500',
                      color: active ? theme.primary : theme.textSecondary,
                      marginTop: 2,
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <DepartmentRoutingModal
            complaint={routingComplaint}
            theme={theme}
            onClose={() => setRoutingComplaint(null)}
          />
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  shell: { flex: 1 },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  headerBrand: { fontSize: 18, fontWeight: '800' },
  langSwitchBtn: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  content: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
