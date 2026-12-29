import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildVerifiedHelplineTelUri } from '../src/utils/emergencyDialer.ts';

describe('Allowlisted Emergency Helpline Dialer', () => {
  it('constructs safe tel: links strictly for verified TN/Madurai helplines', () => {
    assert.equal(buildVerifiedHelplineTelUri('112'), 'tel:112');
    assert.equal(buildVerifiedHelplineTelUri('94987-94987'), 'tel:9498794987');
  });

  it('blocks unverified or arbitrary phone numbers', () => {
    assert.throws(() => buildVerifiedHelplineTelUri('9999999999'), /unverified helpline/);
  });
});
