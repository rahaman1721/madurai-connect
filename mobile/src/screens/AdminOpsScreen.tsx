import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Building2, Camera, CheckCircle2, Eye, EyeOff, MapPin, ShieldCheck } from 'lucide-react-native';
import { MADURAI_LOCALITIES, VERIFIED_DEPARTMENTS } from '../data/verifiedMaduraiData.ts';
import { getStrings } from '../localization/index.ts';
import { useAppStore } from '../store/useAppStore.ts';
import type { ThemePalette } from '../theme/tokens.ts';
import { RADIUS, SPACING } from '../theme/tokens.ts';
import type { ComplaintRecord } from '../types/domain.ts';
import { sortComplaintsForAdminTriage } from '../utils/escalationQueue.ts';
import { getMaduraiZoneByWard } from '../utils/wardDirectory.ts';
import { CivicButton, CivicCard, IndependenceBanner, StatusChip } from '../components/ui/CivicUI.tsx';
import { ZoneHeatmapCard } from '../components/ZoneHeatmapCard.tsx';
import { IssueDetailModal } from './IssueDetailModal.tsx';

/**
 * In-App Admin Operations screen:
 * Lets an authorized Admin ID watch ALL Madurai localities by area/zone name & landmark
 * WITHOUT GPS coordinates or 2km distance locks, inspect photos, and verify/resolve reports.
 */
export function AdminOpsScreen({ theme }: { theme: ThemePalette }) {
  const language = useAppStore((s) => s.language);
  const adminIdCode = useAppStore((s) => s.adminIdCode);
  const displayName = useAppStore((s) => s.displayName);
  const complaints = useAppStore((s) => s.complaints);
  const adminUpdateComplaintStatus = useAppStore((s) => s.adminUpdateComplaintStatus);
  const toggleComplaintMapVisibility = useAppStore((s) => s.toggleComplaintMapVisibility);

  const t = getStrings(language);
  const [selectedLocality, setSelectedLocality] = useState<string>('all');
  const [priorityMode, setPriorityMode] = useState<boolean>(true);
  const [inspectIssue, setInspectIssue] = useState<ComplaintRecord | null>(null);

  const areaFiltered = useMemo(() => {
    const base = complaints.filter(
      (c) =>
        selectedLocality === 'all' ||
        c.localityId === selectedLocality ||
        c.localityName.toLowerCase() ===
          MADURAI_LOCALITIES.find((l) => l.id === selectedLocality)?.localityNameEn.toLowerCase(),
    );
    if (!priorityMode) return base;
    return sortComplaintsForAdminTriage(base).map((entry) => entry.complaint);
  }, [complaints, selectedLocality, priorityMode]);

  const countsByLocality = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of complaints) {
      map.set(c.localityName, (map.get(c.localityName) ?? 0) + 1);
    }
    return map;
  }, [complaints]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={styles.container}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.heading, { color: theme.textPrimary }]}>
            {language === 'ta' ? 'மதுரை நிர்வாகக் கட்டுப்பாட்டகம்' : 'Madurai Admin Operations'}
          </Text>
          <Text style={{ color: theme.teal, fontSize: 12.5, fontWeight: '700' }}>
            {displayName} • Admin ID: {adminIdCode ?? 'ADMIN'}
          </Text>
        </View>
        <StatusChip label="ALL MADURAI (NO GPS)" toneColor={theme.primary} bgColor={theme.primarySoft} />
      </View>

      <IndependenceBanner
        text={
          language === 'ta'
            ? 'நிர்வாகப் பார்வை: GPS ஆயத்தொலைவுகள் இன்றி அனைத்து மதுரைப் பகுதிகளையும் நிலையான பகுதி & அடையாளம் அடிப்படையில் பார்வையிடலாம்.'
            : 'Admin Directory Watch: Monitors ALL Madurai neighborhoods by locality, zone, and landmark without requiring GPS coordinates.'
        }
        theme={theme}
        compact
      />

      <ZoneHeatmapCard complaints={complaints} language={language} theme={theme} />

      {/* Locality summary overview cards across all Madurai without GPS */}
      <View style={styles.rowBetween}>
        <Text style={[styles.subHeading, { color: theme.textPrimary }]}>
          {language === 'ta' ? 'மதுரை பகுதிகள் (GPS இன்றி)' : 'Watch All Madurai Locations'}
        </Text>
        <Pressable
          onPress={() => setPriorityMode((v) => !v)}
          style={[styles.locPill, { borderColor: theme.primary, backgroundColor: priorityMode ? theme.primarySoft : theme.surface }]}
        >
          <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 11.5 }}>
            {priorityMode ? 'Sort: Urgent SLA First' : 'Sort: Chronological'}
          </Text>
        </Pressable>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
        <View style={styles.pillRow}>
          <Pressable
            onPress={() => setSelectedLocality('all')}
            style={[
              styles.locPill,
              {
                borderColor: selectedLocality === 'all' ? theme.primary : theme.border,
                backgroundColor: selectedLocality === 'all' ? theme.primary : theme.surface,
              },
            ]}
          >
            <Text style={{ color: selectedLocality === 'all' ? '#FFFFFF' : theme.textPrimary, fontWeight: '700', fontSize: 12 }}>
              All Madurai ({complaints.length})
            </Text>
          </Pressable>
          {MADURAI_LOCALITIES.map((loc) => {
            const active = selectedLocality === loc.id;
            const count = countsByLocality.get(loc.localityNameEn) ?? 0;
            return (
              <Pressable
                key={loc.id}
                onPress={() => setSelectedLocality(loc.id)}
                style={[
                  styles.locPill,
                  {
                    borderColor: active ? theme.teal : theme.border,
                    backgroundColor: active ? theme.teal : theme.surface,
                  },
                ]}
              >
                <Text style={{ color: active ? '#FFFFFF' : theme.textPrimary, fontWeight: '700', fontSize: 12 }}>
                  {language === 'ta' ? loc.localityNameTa : loc.localityNameEn} ({count})
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {areaFiltered.map((item) => {
        const dept = VERIFIED_DEPARTMENTS.find((d) => d.id === item.routedDepartmentId);
        const locMeta = MADURAI_LOCALITIES.find(
          (l) => l.id === item.localityId || l.localityNameEn.toLowerCase() === item.localityName.toLowerCase(),
        );
        let zoneTag = '';
        if (item.wardNumber && item.wardNumber >= 1 && item.wardNumber <= 100) {
          zoneTag = ` • Zone ${getMaduraiZoneByWard(item.wardNumber).zoneNumber}`;
        }
        return (
          <CivicCard key={item.id} theme={theme}>
            <View style={styles.rowBetween}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <MapPin size={14} color={theme.primary} />
                <Text style={{ color: theme.primary, fontWeight: '800', fontSize: 12.5 }}>
                  {item.localityName}
                  {locMeta?.postalCode ? ` (${locMeta.postalCode})` : ''}{zoneTag}
                </Text>
              </View>
              <StatusChip
                label={t.statuses[item.status]}
                toneColor={item.status === 'resolved_verified' ? theme.success : theme.teal}
                bgColor={theme.tealSoft}
              />
            </View>

            <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>{item.title}</Text>
            <Text style={{ color: theme.textSecondary, fontSize: 12.5, marginTop: 4 }}>{item.description}</Text>

            <Text style={{ color: theme.textPrimary, fontSize: 12, marginTop: 6, fontWeight: '600' }}>
              Landmark: {item.landmark || 'Main public stretch / area landmark'}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <Building2 size={13} color={theme.textSecondary} />
              <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                {dept ? dept.shortCode : item.routedDepartmentId} • {item.trackingCode}
                {item.isSample ? ' (SAMPLE)' : ''}
              </Text>
            </View>

            {item.photoUris.length > 0 && (
              <Image
                source={{ uri: item.photoUris[0]! }}
                style={{ width: '100%', height: 140, borderRadius: 8, marginTop: 8 }}
                resizeMode="cover"
              />
            )}

            <View style={styles.adminActionGrid}>
              <Pressable
                onPress={() => setInspectIssue(item)}
                style={[styles.miniAction, { borderColor: theme.primary, backgroundColor: theme.primarySoft }]}
              >
                <Camera size={13} color={theme.primary} />
                <Text style={{ color: theme.primary, fontWeight: '700', fontSize: 11.5 }}>Inspect Report</Text>
              </Pressable>

              <Pressable
                onPress={() => adminUpdateComplaintStatus(item.id, 'acknowledged_verified', 'Admin acknowledged report.')}
                style={[styles.miniAction, { borderColor: theme.teal, backgroundColor: theme.tealSoft }]}
              >
                <ShieldCheck size={13} color={theme.teal} />
                <Text style={{ color: theme.teal, fontWeight: '700', fontSize: 11.5 }}>Verify / Ack</Text>
              </Pressable>

              <Pressable
                onPress={() => adminUpdateComplaintStatus(item.id, 'resolved_verified', 'Resolved & verified by Admin.')}
                style={[styles.miniAction, { borderColor: theme.success, backgroundColor: '#DCFCE7' }]}
              >
                <CheckCircle2 size={13} color={theme.success} />
                <Text style={{ color: theme.success, fontWeight: '700', fontSize: 11.5 }}>Mark Resolved</Text>
              </Pressable>

              <Pressable
                onPress={() => toggleComplaintMapVisibility(item.id)}
                style={[styles.miniAction, { borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}
              >
                {item.isPublicMapVisible ? (
                  <EyeOff size={13} color={theme.textSecondary} />
                ) : (
                  <Eye size={13} color={theme.teal} />
                )}
                <Text style={{ color: theme.textSecondary, fontWeight: '700', fontSize: 11.5 }}>
                  {item.isPublicMapVisible ? 'Hide Map Pin' : 'Show Map Pin'}
                </Text>
              </Pressable>
            </View>
          </CivicCard>
        );
      })}

      <CivicCard theme={theme}>
        <CivicButton
          label={language === 'ta' ? 'அனைத்து மதுரைப் பகுதிகளையும் காட்டு' : 'Reset Filter to All Madurai'}
          onPress={() => setSelectedLocality('all')}
          theme={theme}
          variant="outline"
        />
      </CivicCard>

      <IssueDetailModal
        issue={inspectIssue}
        theme={theme}
        hideCoordinates
        onClose={() => setInspectIssue(null)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: 40 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 10 },
  heading: { fontSize: 19, fontWeight: '800' },
  subHeading: { fontSize: 14, fontWeight: '800', marginBottom: 8 },
  pillRow: { flexDirection: 'row', gap: 8 },
  locPill: { borderWidth: 1, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 7 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  cardTitle: { fontSize: 14.5, fontWeight: '700', marginTop: 8 },
  adminActionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  miniAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
});
