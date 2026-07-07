import { describe, it, expect } from 'vitest';
import { mapDocumentFields } from './field-mapper';

describe('mapDocumentFields', () => {
  it('maps known snake_case document keys to camelCase shipment fields', () => {
    const parsed = mapDocumentFields({
      shipment_reference: 'SAF-IMP-2026-0007',
      exporter: 'BlueRiver Manufacturing Ltd',
      invoice_value: 48250.0,
      hs_code: '8413.70',
      gross_weight_kg: 12750,
      ispm15_certified: null,
    });

    expect(parsed).toEqual({
      exporter: 'BlueRiver Manufacturing Ltd',
      invoiceValue: 48250.0,
      hsCode: '8413.70',
      grossWeightKg: 12750,
    });
  });

  it('ignores unknown keys and returns an empty object for an empty payload', () => {
    expect(mapDocumentFields({ some_unknown_field: 'x' })).toEqual({});
    expect(mapDocumentFields({})).toEqual({});
  });
});
