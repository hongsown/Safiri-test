import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { packagingRule } from './packaging.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('packagingRule', () => {
  it('returns no issues for wood packaging with confirmed ISPM-15 certification', () => {
    expect(packagingRule(buildShipment({ packagingType: 'wooden crates', ispm15Certified: true }), null)).toEqual([]);
  });

  it('returns no issues for non-wood packaging regardless of certification', () => {
    expect(packagingRule(buildShipment({ packagingType: 'cardboard boxes', ispm15Certified: null }), null)).toEqual([]);
  });

  it('flags wood packaging with missing certification as HIGH', () => {
    const issues = packagingRule(buildShipment({ packagingType: 'wooden crates', ispm15Certified: null }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'WOOD_PACKAGING_MISSING_CERTIFICATION', severity: IssueSeverity.HIGH }),
    ]);
  });

  it('flags wood packaging with certification explicitly false as HIGH', () => {
    const issues = packagingRule(buildShipment({ packagingType: 'wood pallets', ispm15Certified: false }), null);
    expect(issues).toHaveLength(1);
  });
});
