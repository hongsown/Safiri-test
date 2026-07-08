import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { invoiceValueRule } from './invoice-value.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('invoiceValueRule', () => {
  it('returns no issues for a normal invoice value', () => {
    expect(invoiceValueRule(buildShipment({ invoiceValue: '48250.00' }), null)).toEqual([]);
  });

  it('flags a zero or negative invoice value as CRITICAL', () => {
    const issues = invoiceValueRule(buildShipment({ invoiceValue: '0' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'INVALID_INVOICE_VALUE', severity: IssueSeverity.CRITICAL }),
    ]);
  });

  it('flags an invoice value over $10,000,000 as MEDIUM ("suspicious")', () => {
    const issues = invoiceValueRule(buildShipment({ invoiceValue: '10000000.01' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'SUSPICIOUS_INVOICE_VALUE', severity: IssueSeverity.MEDIUM }),
    ]);
  });

  it('returns no issues when invoice value is missing (handled by the required-fields rule instead)', () => {
    expect(invoiceValueRule(buildShipment({ invoiceValue: null }), null)).toEqual([]);
  });
});
