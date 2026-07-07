import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { isoCodesRule } from './iso-codes.rule';
import { IssueSeverity } from '../entities/validation-issue.entity';

describe('isoCodesRule', () => {
  it('accepts recognized country and currency codes', () => {
    expect(isoCodesRule(buildShipment({ countryOfOrigin: 'CN', currency: 'USD' }), null)).toEqual([]);
  });

  it('flags an unrecognized country code as MEDIUM', () => {
    const issues = isoCodesRule(buildShipment({ countryOfOrigin: 'ZZ' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'UNRECOGNIZED_COUNTRY_CODE', severity: IssueSeverity.MEDIUM, field: 'countryOfOrigin' }),
    ]);
  });

  it('flags an unrecognized currency code as MEDIUM', () => {
    const issues = isoCodesRule(buildShipment({ currency: 'ZZZ' }), null);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'UNRECOGNIZED_CURRENCY_CODE', severity: IssueSeverity.MEDIUM, field: 'currency' }),
    ]);
  });

  it('returns no issues when country/currency are missing (handled by the required-fields rule instead)', () => {
    expect(isoCodesRule(buildShipment({ countryOfOrigin: null, currency: null }), null)).toEqual([]);
  });
});
