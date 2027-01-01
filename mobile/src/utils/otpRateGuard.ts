export interface OtpAttemptState {
  lastRequestedAtMs: number;
  attemptCount: number;
}

export interface OtpDispatchVerdict {
  allowed: boolean;
  waitSecondsRemaining: number;
  nextState: OtpAttemptState;
  reason: string;
}

const DEFAULT_COOLDOWN_MS = 30_000;
const DEFAULT_MAX_ATTEMPTS = 5;

/**
 * Enforces cooldown windows and maximum dispatch attempts per citizen mobile number
 * to mitigate SMS gateway abuse and fake-report floods.
 */
export function evaluateOtpDispatchRequest(
  previous: OtpAttemptState | null,
  nowMs: number,
  cooldownMs = DEFAULT_COOLDOWN_MS,
  maxAttempts = DEFAULT_MAX_ATTEMPTS,
): OtpDispatchVerdict {
  if (!previous) {
    return {
      allowed: true,
      waitSecondsRemaining: 0,
      nextState: { lastRequestedAtMs: nowMs, attemptCount: 1 },
      reason: 'Initial OTP dispatch permitted.',
    };
  }

  if (previous.attemptCount >= maxAttempts) {
    return {
      allowed: false,
      waitSecondsRemaining: 0,
      nextState: previous,
      reason: `Maximum ${maxAttempts} OTP requests reached for this verification window.`,
    };
  }

  const elapsed = Math.max(0, nowMs - previous.lastRequestedAtMs);
  if (elapsed < cooldownMs) {
    const waitSecondsRemaining = Math.ceil((cooldownMs - elapsed) / 1000);
    return {
      allowed: false,
      waitSecondsRemaining,
      nextState: previous,
      reason: `Please wait ${waitSecondsRemaining}s before requesting another OTP.`,
    };
  }

  return {
    allowed: true,
    waitSecondsRemaining: 0,
    nextState: { lastRequestedAtMs: nowMs, attemptCount: previous.attemptCount + 1 },
    reason: 'OTP resend permitted after cooldown.',
  };
}
