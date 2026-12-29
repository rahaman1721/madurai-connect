import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { VERIFIED_DEPARTMENTS } from '../data/verifiedMaduraiData.ts';
import { getStrings } from '../localization/index.ts';
import { useAppStore } from '../store/useAppStore.ts';
import type { ThemePalette } from '../theme/tokens.ts';
import { RADIUS, SPACING } from '../theme/tokens.ts';
import type { ComplaintRecord } from '../types/domain.ts';
import { filterComplaintsByBilingualQuery } from '../utils/civicSearch.ts';
import { evaluateCivicSla } from '../utils/slaTracker.ts';
import { buildComplaintCardAccessibilityLabel } from '../utils/accessibilityLabels.ts';
import { CivicButton, CivicCard, StatusChip } from '../components/ui/CivicUI.tsx';
import { IssueDetailModal } from './IssueDetailModal.tsx';

export function MyComplaintsScreen({
  theme,
  onOpenRouting,
}: {
  theme: ThemePalette;
  onOpenRouting: (record: ComplaintRecord) => void;
}) {
  const language = useAppStore((s) => s.language);
  const userId = useAppStore((s) => s.userId);
  const complaints = useAppStore((s) => s.complaints);
  const drafts = useAppStore((s) => s.drafts);
  const syncAllDrafts = useAppStore((s) => s.syncAllDrafts);
  const deleteDraft = useAppStore((s) => s.deleteDraft);
  const resolveComplaintAsCitizen = useAppStore((s) => s.resolveComplaintAsCitizen);
  const reopenComplaint = useAppStore((s) => s.reopenComplaint);
  const t = getStrings(language);

  const [tab, setTab] = useState<'active' | 'drafts'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [detailIssue, setDetailIssue] = useState<ComplaintRecord | null>(null);

  const myRecords = useMemo(() => {
    const owned = complaints.filter((c) => !c.isSample);
    return filterComplaintsByBilingualQuery(owned, searchQuery);
  }, [complaints, searchQuery]);

  const handleSync = async () => {
    const res = await syncAllDrafts();
    setSyncMessage(
      `Synced ${res.syncedIds.length} draft(s). ${
        res.failedIds.length > 0 ? `${res.failedIds.length} draft(s) still need minimum description details.` : ''
      }`,
    );
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={styles.container}>
      <Text style={[styles.heading, { color: theme.textPrimary }]}>{t.complaints.title}</Text>

      <View style={styles.tabRow}>
        <Pressable
          onPress={() => setTab('active')}
          style={[
            styles.tabBtn,
            {
              backgroundColor: tab === 'active' ? theme.primary : theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <Text style={{ color: tab === 'active' ? '#FFFFFF' : theme.textPrimary, fontWeight: '700' }}>
            {t.complaints.activeTab} ({myRecords.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab('drafts')}
          style={[
            styles.tabBtn,
            {
              backgroundColor: tab === 'drafts' ? theme.primary : theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <Text style={{ color: tab === 'drafts' ? '#FFFFFF' : theme.textPrimary, fontWeight: '700' }}>
            {t.complaints.draftsTab} ({drafts.length})
          </Text>
        </Pressable>
      </View>

      {tab === 'active' && (
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={
            language === 'ta'
              ? 'புகார்களைத் தேடுக (EN / தமிழ் / Tanglish)...'
              : 'Search complaints (EN / Tamil / Tanglish)...'
          }
          placeholderTextColor={theme.textSecondary}
          style={[
            styles.searchInput,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              color: theme.textPrimary,
            },
          ]}
        />
      )}

      {tab === 'active' ? (
        myRecords.length === 0 ? (
          <CivicCard theme={theme}>
            <Text style={{ color: theme.textPrimary, fontWeight: '700', fontSize: 15 }}>
              {t.complaints.emptyTitle}
            </Text>
            <Text style={{ color: theme.textSecondary, marginTop: 4 }}>{t.complaints.emptyBody}</Text>
          </CivicCard>
        ) : (
          myRecords.map((item) => {
            const dept = VERIFIED_DEPARTMENTS.find((d) => d.id === item.routedDepartmentId);
            const isVerified =
              item.verificationSource === 'admin_verified' ||
              item.verificationSource === 'authorized_api';
            const badgeLabel = isVerified
              ? t.complaints.verificationTagAdmin
              : item.verificationSource === 'user_reported'
                ? t.complaints.verificationTagUser
                : t.complaints.verificationTagSystem;
            const sla = evaluateCivicSla(item);
            const toneColor = isVerified
              ? theme.teal
              : item.verificationSource === 'user_reported'
                ? theme.accentOrange
                : theme.primary;
            const bgColor = isVerified
              ? theme.tealSoft
              : item.verificationSource === 'user_reported'
                ? theme.accentOrangeSoft
                : theme.primarySoft;

            return (
              <CivicCard key={item.id} theme={theme}>
                <View style={styles.rowBetween} accessibilityLabel={buildComplaintCardAccessibilityLabel(item, language)}>
                  <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '700' }}>
                    {item.trackingCode}
                  </Text>
                  <StatusChip label={t.statuses[item.status]} toneColor={toneColor} bgColor={bgColor} />
                </View>

                <Text style={[styles.itemTitle, { color: theme.textPrimary }]}>{item.title}</Text>
                <Text style={{ color: theme.textSecondary, fontSize: 12.5, marginTop: 4 }}>
                  {item.localityName} • {dept ? (language === 'ta' ? dept.nameTa : dept.nameEn) : item.routedDepartmentId}
                </Text>

                <Text style={{ color: toneColor, fontSize: 11.5, fontWeight: '700', marginTop: 6 }}>
                  {badgeLabel}
                </Text>

                <Text
                  style={{
                    color: sla.isOverdue ? theme.danger : theme.textSecondary,
                    fontSize: 11.5,
                    fontWeight: '600',
                    marginTop: 4,
                  }}
                >
                  SLA ({sla.targetHours}h target · {sla.elapsedHours}h elapsed): {sla.escalationHint}
                </Text>

                {item.officialReferences.length > 0 && (
                  <Text style={{ color: theme.textPrimary, fontSize: 12, marginTop: 6, fontWeight: '600' }}>
                    Official Ref: #{item.officialReferences.map((r) => r.referenceNumber).join(', ')}
                  </Text>
                )}

                <View style={{ marginTop: 10, gap: 8 }}>
                  {item.status !== 'resolved_verified' ? (
                    <CivicButton
                      label={
                        language === 'ta'
                          ? 'பிரச்சனை தீர்க்கப்பட்டது (Mark Resolved)'
                          : 'Mark Issue as Resolved (Confirmed)'
                      }
                      onPress={() => resolveComplaintAsCitizen(item.id)}
                      theme={theme}
                      variant="primary"
                    />
                  ) : (
                    <CivicButton
                      label={language === 'ta' ? 'மீண்டும் திறக்கவும் (Reopen)' : 'Issue Still Unresolved? Reopen'}
                      onPress={() => reopenComplaint(item.id)}
                      theme={theme}
                      variant="outline"
                    />
                  )}
                  <CivicButton
                    label={language === 'ta' ? 'படம், இடம் & விவரம் பார்க்க' : 'View Photos, Landmark & Details'}
                    onPress={() => setDetailIssue(item)}
                    theme={theme}
                    variant="outline"
                  />
                  <CivicButton
                    label="Open Routing & Status Actions"
                    onPress={() => onOpenRouting(item)}
                    theme={theme}
                    variant="secondary"
                  />
                </View>
              </CivicCard>
            );
          })
        )
      ) : (
        <View>
          {drafts.length > 0 && (
            <View style={{ marginBottom: 12 }}>
              <CivicButton label={t.complaints.syncDraftsBtn} onPress={handleSync} theme={theme} variant="secondary" />
              {syncMessage && (
                <Text style={{ color: theme.teal, fontWeight: '600', marginTop: 6 }}>{syncMessage}</Text>
              )}
            </View>
          )}
          {drafts.length === 0 ? (
            <CivicCard theme={theme}>
              <Text style={{ color: theme.textSecondary }}>No offline drafts queued.</Text>
            </CivicCard>
          ) : (
            drafts.map((d) => (
              <CivicCard key={d.localDraftId} theme={theme}>
                <Text style={{ color: theme.textPrimary, fontWeight: '700' }}>
                  {d.title || 'Untitled Civic Draft'}
                </Text>
                <Text style={{ color: theme.textSecondary, fontSize: 12.5, marginTop: 4 }}>
                  {d.localityName} • Saved {new Date(d.updatedAt).toLocaleString()}
                </Text>
                <View style={{ marginTop: 10 }}>
                  <CivicButton
                    label="Discard Draft"
                    onPress={() => deleteDraft(d.localDraftId)}
                    theme={theme}
                    variant="danger"
                  />
                </View>
              </CivicCard>
            ))
          )}
        </View>
      )}
      <IssueDetailModal
        issue={detailIssue}
        theme={theme}
        onClose={() => setDetailIssue(null)}
        onOpenRouting={onOpenRouting}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: 40 },
  heading: { fontSize: 21, fontWeight: '800', marginBottom: 12 },
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: SPACING.md },
  tabBtn: { flex: 1, borderWidth: 1, borderRadius: RADIUS.md, paddingVertical: 10, alignItems: 'center' },
  searchInput: { borderWidth: 1, borderRadius: RADIUS.md, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13.5, marginBottom: SPACING.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  itemTitle: { fontSize: 15, fontWeight: '700', marginTop: 8 },
});
