import { describe, it, expect } from 'vitest';
import { buildShipment } from '../../../test/factories/shipment.factory';
import { documentMismatchRule } from './document-mismatch.rule';
import { Document } from '../../documents/entities/document.entity';
import { IssueSeverity } from '../entities/validation-issue.entity';

function buildDocument(parsedFields: Record<string, any>): Document {
  return { id: 'doc-1', shipmentId: 'test-shipment-id', rawPayload: {}, parsedFields, createdAt: new Date() };
}

describe('documentMismatchRule', () => {
  it('returns no issues when there is no ingested document', () => {
    expect(documentMismatchRule(buildShipment(), null)).toEqual([]);
  });

  it('returns no issues when document fields match the shipment', () => {
    const doc = buildDocument({ exporter: 'BlueRiver Manufacturing Ltd', hsCode: '8413.70' });
    expect(documentMismatchRule(buildShipment(), doc)).toEqual([]);
  });

  it('flags each mismatched field as MEDIUM', () => {
    const doc = buildDocument({ exporter: 'A Different Exporter', hsCode: '8413.70' });
    const issues = documentMismatchRule(buildShipment(), doc);
    expect(issues).toEqual([
      expect.objectContaining({ issueType: 'DOCUMENT_SHIPMENT_MISMATCH', severity: IssueSeverity.MEDIUM, field: 'exporter' }),
    ]);
  });

  it('does not flag decimal-backed fields as mismatched when the document supplies a number and the shipment stores its decimal-column string', () => {
    // buildShipment() stores invoiceValue: '48250.00' and grossWeightKg: '12750.00'.
    const doc = buildDocument({ invoiceValue: 48250, grossWeightKg: 12750 });
    expect(documentMismatchRule(buildShipment(), doc)).toEqual([]);
  });
});
