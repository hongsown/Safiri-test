import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { containerNumberRule } from './container-number.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('containerNumberRule', () => {
  it('accepts a valid ISO 6346 container number', () => {
    expect(containerNumberRule(buildShipment({ containerNumber: 'CSQU3054383' }), null)).toEqual([]);
  });

  it('flags an invalid container number as MEDIUM', () => {
    const issues = containerNumberRule(buildShipment({ containerNumber: 'MSCU1234567' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'INVALID_CONTAINER_NUMBER_FORMAT', severity: IssueSeverity.MEDIUM }),
    ]);
  });

  it('returns no issues when container number is missing (handled by the required-fields rule instead)', () => {
    expect(containerNumberRule(buildShipment({ containerNumber: null }), null)).toEqual([]);
  });
});
