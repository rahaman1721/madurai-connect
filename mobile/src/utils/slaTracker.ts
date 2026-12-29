import type { ComplaintRecord, SeverityLevel } from '../types/domain.ts';

export interface SlaAssessment {
  targetHours: number;
  elapsedHours: number;
  isOverdue: boolean;
  escalationHint: string;
}

const TARGET_HOURS_BY_SEVERITY: Record<SeverityLevel, number> = {
  emergency: 4,
  high: 24,
  medium: 72,
  low: 120,
};

export function evaluateCivicSla(
  complaint: ComplaintRecord,
  nowMs = Date.now(),
): SlaAssessment {
  const targetHours = TARGET_HOURS_BY_SEVERITY[complaint.severity];
  if (complaint.status === 'resolved_verified') {
    return {
      targetHours,
      elapsedHours: 0,
      isOverdue: false,
      escalationHint: 'Resolved cleanly.',
    };
  }

  const createdMs = Date.parse(complaint.createdAt);
  const elapsedHours = Number.isFinite(createdMs)
    ? Math.max(0, Number(((nowMs - createdMs) / 3_600_000).toFixed(1)))
    : 0;
  const isOverdue = elapsedHours > targetHours;

  return {
    targetHours,
    elapsedHours,
    isOverdue,
    escalationHint: isOverdue
      ? 'Past expected citizen follow-up window; consider escalating to CM Helpline 1100 with reference ID.'
      : `Within ${targetHours}h severity target window.`,
  };
}
