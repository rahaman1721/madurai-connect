import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getMaduraiZoneByWard } from '../src/utils/wardDirectory.ts';

describe('Madurai Corporation 5-Zone Ward Directory', () => {
  it('maps Ward 1..100 cleanly across East, North, Central, South & West zones', () => {
    assert.equal(getMaduraiZoneByWard(12).zoneNumber, 1);
    assert.equal(getMaduraiZoneByWard(28).zoneNumber, 2);
    assert.equal(getMaduraiZoneByWard(42).zoneNumber, 3);
    assert.equal(getMaduraiZoneByWard(77).zoneNumber, 4);
    assert.equal(getMaduraiZoneByWard(96).zoneNumber, 5);
  });

  it('rejects out-of-range ward numbers cleanly', () => {
    assert.throws(() => getMaduraiZoneByWard(0), /between 1 and 100/);
    assert.throws(() => getMaduraiZoneByWard(101), /between 1 and 100/);
  });
});
