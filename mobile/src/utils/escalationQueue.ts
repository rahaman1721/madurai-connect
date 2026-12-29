import type { ComplaintRecord, SeverityLevel } from '../types/domain.ts';
import { evaluateCivicSla } from './slaTracker.ts';

const SEVERITY_WEIGHT: Record<SeverityLevel, number> = {
  emergency: 100,
  high: 60,
  medium: 30,
  low: 10,
};

export interface RankedComplaintTriage {
  complaint: ComplaintRecord;
  triageScore: number;
  isOverdue: boolean;
}

export function computeTriageScore(complaint: ComplaintRecord, nowMs = Date.now()): RankedComplaintTriage {
  if (complaint.status === 'resolved_verified') {
    return { complaint, triageScore: 0, isOverdue: false };
  }
  const sla = evaluateCivicSla(complaint, nowMs);
  const base = SEVERITY_WEIGHT[complaint.severity];
  const overdueBonus = sla.isOverdue ? 45 : 0;
  const photoBonus = Math.min(15, complaint.photoUris.length * 5);
  const liveBonus = complaint.isSample ? 0 : 10;

  return {
    complaint,
    triageScore: base + overdueBonus + photoBonus + liveBonus,
    isOverdue: sla.isOverdue,
  };
}

export function sortComplaintsForAdminTriage(records: ComplaintRecord[], nowMs = Date.now()): RankedComplaintTriage[] {
  return records
    .map((item) => computeTriageScore(item, nowMs))
    .sort((a, b) => b.triageScore - a.triageScore || Date.parse(b.complaint.createdAt) - Date.parse(a.complaint.createdAt));
}
