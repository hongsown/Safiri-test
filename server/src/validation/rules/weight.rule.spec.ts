import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { weightRule } from './weight.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('weightRule', () => {
  it('returns no issues when gross weight is at or above net weight', () => {
    expect(weightRule(buildShipment({ grossWeightKg: '12750', netWeightKg: '12100' }), null)).toEqual([]);
    expect(weightRule(buildShipment({ grossWeightKg: '100', netWeightKg: '100' }), null)).toEqual([]);
  });

  it('flags gross weight below net weight as CRITICAL', () => {
    const issues = weightRule(buildShipment({ grossWeightKg: '100', netWeightKg: '200' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'GROSS_WEIGHT_BELOW_NET_WEIGHT', severity: IssueSeverity.CRITICAL }),
    ]);
  });

  it('returns no issues when either weight is missing', () => {
    expect(weightRule(buildShipment({ grossWeightKg: null }), null)).toEqual([]);
    expect(weightRule(buildShipment({ netWeightKg: null }), null)).toEqual([]);
  });
});
