import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateOtpDispatchRequest } from '../src/utils/otpRateGuard.ts';

describe('evaluateOtpDispatchRequest', () => {
  it('allows initial OTP request and blocks rapid resends within 30s cooldown', () => {
    const first = evaluateOtpDispatchRequest(null, 100_000);
    assert.equal(first.allowed, true);
    assert.equal(first.nextState.attemptCount, 1);

    const rapid = evaluateOtpDispatchRequest(first.nextState, 110_000);
    assert.equal(rapid.allowed, false);
    assert.equal(rapid.waitSecondsRemaining, 20);

    const afterCooldown = evaluateOtpDispatchRequest(first.nextState, 131_000);
    assert.equal(afterCooldown.allowed, true);
    assert.equal(afterCooldown.nextState.attemptCount, 2);
  });

  it('locks further dispatches once max attempts threshold is hit', () => {
    const blocked = evaluateOtpDispatchRequest({ lastRequestedAtMs: 100_000, attemptCount: 5 }, 500_000);
    assert.equal(blocked.allowed, false);
    assert.match(blocked.reason, /Maximum 5 OTP requests/);
  });
});
