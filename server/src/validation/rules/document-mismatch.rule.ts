import { IssueSeverity } from '../entities/validation-issue.entity';
import { RuleIssue, ValidationRule } from './types';
import { valuesDiffer } from '../../common/value-diff.util';

const COMPARABLE_FIELDS = [
  'exporter', 'importer', 'invoiceNumber', 'invoiceValue', 'currency', 'goodsDescription',
  'hsCode', 'countryOfOrigin', 'grossWeightKg', 'netWeightKg', 'numberOfPackages',
  'containerNumber', 'billOfLadingNumber', 'packagingType', 'arrivalDate',
];

export const documentMismatchRule: ValidationRule = (shipment, latestDocument) => {
  if (!latestDocument) return [];

  const issues: RuleIssue[] = [];
  for (const field of COMPARABLE_FIELDS) {
    const docValue = latestDocument.parsedFields[field];
    if (docValue === undefined || docValue === null) continue;

    const shipmentValue = (shipment as any)[field];
    if (valuesDiffer(docValue, shipmentValue)) {
      issues.push({
        issueType: 'DOCUMENT_SHIPMENT_MISMATCH',
        severity: IssueSeverity.MEDIUM,
        field,
        explanation: `Latest ingested document has "${field}" = ${JSON.stringify(docValue)}, but the shipment record has ${JSON.stringify(shipmentValue)}.`,
        suggestedAction: 'Review the ingested document and update the shipment record if the document value is correct.',
      });
    }
  }
  return issues;
};
