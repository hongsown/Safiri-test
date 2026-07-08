import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { hsCodeRule } from './hs-code.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('hsCodeRule', () => {
  it('accepts a well-formed HS code', () => {
    expect(hsCodeRule(buildShipment({ hsCode: '8413.70' }), null)).toEqual([]);
    expect(hsCodeRule(buildShipment({ hsCode: '8413' }), null)).toEqual([]);
  });

  it('flags a malformed HS code as HIGH', () => {
    const issues = hsCodeRule(buildShipment({ hsCode: 'ABCD' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'INVALID_HS_CODE_FORMAT', severity: IssueSeverity.HIGH, field: 'hsCode' }),
    ]);
  });

  it('returns no issues when HS code is missing (handled by the required-fields rule instead)', () => {
    expect(hsCodeRule(buildShipment({ hsCode: null }), null)).toEqual([]);
  });
});
