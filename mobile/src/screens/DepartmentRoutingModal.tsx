import React, { useMemo, useState } from 'react';
import { Linking, Modal, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { getStrings } from '../localization/index.ts';
import { resolveOfficialDepartmentRoute } from '../services/routingEngine.ts';
import { useAppStore } from '../store/useAppStore.ts';
import type { ThemePalette } from '../theme/tokens.ts';
import { RADIUS, SPACING } from '../theme/tokens.ts';
import type { ComplaintRecord } from '../types/domain.ts';
import { CivicButton, CivicCard, IndependenceBanner, StatusChip } from '../components/ui/CivicUI.tsx';

export function DepartmentRoutingModal({
  complaint,
  theme,
  onClose,
}: {
  complaint: ComplaintRecord | null;
  theme: ThemePalette;
  onClose: () => void;
}) {
  const language = useAppStore((s) => s.language);
  const markChannelOpened = useAppStore((s) => s.markChannelOpened);
  const confirmOfficialSubmission = useAppStore((s) => s.confirmOfficialSubmission);
  const t = getStrings(language);

  const [refNumber, setRefNumber] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const routing = useMemo(() => {
    if (!complaint) return null;
    return resolveOfficialDepartmentRoute({
      categoryId: complaint.categoryId,
      subcategoryId: complaint.subcategoryId,
      title: complaint.title,
      description: complaint.description,
      localityName: complaint.localityName,
      landmark: complaint.landmark,
      severity: complaint.severity,
      highwayOverride: complaint.routedDepartmentId === 'tn_highways',
    });
  }, [complaint]);

  if (!complaint || !routing) return null;

  const summary = language === 'ta' ? routing.formattedSummaryTa : routing.formattedSummaryEn;

  const handleCopySummary = async () => {
    await Clipboard.setStringAsync(summary);
    setNotice(t.routing.copiedToast);
  };

  const handleOpenPortal = async () => {
    markChannelOpened(complaint.id);
    if (routing.primaryDepartment.officialPortalUrl) {
      await Linking.openURL(routing.primaryDepartment.officialPortalUrl);
    }
  };

  const handleCallHelpline = async () => {
    markChannelOpened(complaint.id);
    if (routing.primaryDepartment.helplineNumber) {
      await Linking.openURL(`tel:${routing.primaryDepartment.helplineNumber}`);
    }
  };

  const handleConfirmRef = () => {
    try {
      confirmOfficialSubmission(complaint.id, refNumber, routing.primaryDepartment.submissionMode);
      setNotice('Official reference saved cleanly as User-Confirmed!');
      setRefNumber('');
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Enter a valid reference number.');
    }
  };

  return (
    <Modal visible={Boolean(complaint)} animationType="slide" onRequestClose={onClose}>
      <ScrollView style={{ flex: 1, backgroundColor: theme.background }} contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>{t.routing.title}</Text>
          <CivicButton label="Close" onPress={onClose} theme={theme} variant="outline" />
        </View>

        <IndependenceBanner text={t.routing.honestStatusNote} theme={theme} compact />

        <CivicCard theme={theme} style={{ borderColor: theme.teal }}>
          <Text style={{ color: theme.teal, fontSize: 12, fontWeight: '700' }}>
            {t.routing.primaryAuthority}
          </Text>
          <Text style={[styles.deptName, { color: theme.textPrimary }]}>
            {language === 'ta' ? routing.primaryDepartment.nameTa : routing.primaryDepartment.nameEn}
          </Text>
          <View style={{ marginVertical: 6 }}>
            <StatusChip
              label={`${t.routing.lastVerified}: ${routing.primaryDepartment.lastVerifiedDate}`}
              toneColor={theme.teal}
              bgColor={theme.tealSoft}
            />
          </View>
          <Text style={{ color: theme.textSecondary, fontSize: 12.5, lineHeight: 18 }}>
            {language === 'ta'
              ? routing.primaryDepartment.descriptionTa
              : routing.primaryDepartment.descriptionEn}
          </Text>

          <View style={styles.btnStack}>
            <CivicButton label={t.routing.copySummaryBtn} onPress={handleCopySummary} theme={theme} variant="outline" />
            {routing.primaryDepartment.officialPortalUrl && (
              <CivicButton label={t.routing.openPortalBtn} onPress={handleOpenPortal} theme={theme} />
            )}
            {routing.primaryDepartment.helplineNumber && (
              <CivicButton
                label={`${t.routing.callHelplineBtn}: ${routing.primaryDepartment.helplineNumber}`}
                onPress={handleCallHelpline}
                theme={theme}
                variant="secondary"
              />
            )}
          </View>
        </CivicCard>

        {routing.escalationDepartment && (
          <CivicCard theme={theme}>
            <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '700' }}>
              {t.routing.escalationAuthority}
            </Text>
            <Text style={{ color: theme.textPrimary, fontSize: 15, fontWeight: '700', marginTop: 4 }}>
              {language === 'ta'
                ? routing.escalationDepartment.nameTa
                : routing.escalationDepartment.nameEn}
            </Text>
            {routing.escalationDepartment.helplineNumber && (
              <Text style={{ color: theme.primary, marginTop: 4, fontWeight: '700' }}>
                Helpline: {routing.escalationDepartment.helplineNumber}
              </Text>
            )}
          </CivicCard>
        )}

        <CivicCard theme={theme}>
          <Text style={{ color: theme.textPrimary, fontSize: 14.5, fontWeight: '700', marginBottom: 8 }}>
            {t.routing.confirmUserSubmissionTitle}
          </Text>
          <TextInput
            value={refNumber}
            onChangeText={setRefNumber}
            placeholder={t.routing.refInputLabel}
            placeholderTextColor={theme.textSecondary}
            style={[
              styles.input,
              { color: theme.textPrimary, borderColor: theme.border, backgroundColor: theme.surfaceElevated },
            ]}
          />
          <CivicButton label={t.routing.markSubmittedBtn} onPress={handleConfirmRef} theme={theme} variant="secondary" />
          {notice && <Text style={{ color: theme.accentOrange, marginTop: 8, fontWeight: '600' }}>{notice}</Text>}
        </CivicCard>

        <CivicCard theme={theme}>
          <Text style={{ color: theme.textSecondary, fontSize: 12, fontWeight: '700', marginBottom: 6 }}>
            Prepared Summary ({language.toUpperCase()})
          </Text>
          <Text style={{ color: theme.textPrimary, fontSize: 12.5, lineHeight: 18 }}>{summary}</Text>
        </CivicCard>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { padding: SPACING.md, paddingBottom: 48 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  title: { fontSize: 19, fontWeight: '800', flex: 1, marginRight: 8 },
  deptName: { fontSize: 17, fontWeight: '800', marginTop: 4 },
  btnStack: { gap: 8, marginTop: 12 },
  input: { borderWidth: 1, borderRadius: RADIUS.sm, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 10 },
});
