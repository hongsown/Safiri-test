import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { requiredFieldsRule } from './required-fields.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('requiredFieldsRule', () => {
  it('returns no issues for a fully populated shipment', () => {
    expect(requiredFieldsRule(buildShipment(), null)).toEqual([]);
  });

  it('flags a missing HIGH-severity field', () => {
    const issues = requiredFieldsRule(buildShipment({ exporter: null }), null);
    expect(issues).toEqual([
      expect.objectContaining({ field: 'exporter', severity: IssueSeverity.HIGH }),
    ]);
  });

  it('flags missing countryOfOrigin, billOfLadingNumber, and invoiceValue as CRITICAL', () => {
    const issues = requiredFieldsRule(
      buildShipment({ countryOfOrigin: null, billOfLadingNumber: null, invoiceValue: null }),
      null,
    );
    expect(issues).toHaveLength(3);
    for (const issue of issues) {
      expect(issue.severity).toBe(IssueSeverity.CRITICAL);
    }
  });
});
