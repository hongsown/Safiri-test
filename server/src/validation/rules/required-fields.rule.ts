import { IssueSeverity } from '../entities/validation-issue.entity';
import { RuleIssue, ValidationRule } from './types';

const CRITICAL_FIELDS: readonly string[] = ['countryOfOrigin', 'billOfLadingNumber', 'invoiceValue'];

const REQUIRED_FIELDS: { field: string; label: string }[] = [
  { field: 'exporter', label: 'Exporter' },
  { field: 'importer', label: 'Importer' },
  { field: 'invoiceNumber', label: 'Commercial invoice number' },
  { field: 'invoiceValue', label: 'Invoice value' },
  { field: 'currency', label: 'Currency' },
  { field: 'goodsDescription', label: 'Goods description' },
  { field: 'hsCode', label: 'HS code' },
  { field: 'countryOfOrigin', label: 'Country of origin' },
  { field: 'grossWeightKg', label: 'Gross weight' },
  { field: 'netWeightKg', label: 'Net weight' },
  { field: 'numberOfPackages', label: 'Number of packages' },
  { field: 'containerNumber', label: 'Container number' },
  { field: 'billOfLadingNumber', label: 'Bill of Lading number' },
  { field: 'packagingType', label: 'Packaging type' },
  { field: 'arrivalDate', label: 'Arrival date' },
];

export const requiredFieldsRule: ValidationRule = (shipment) => {
  const issues: RuleIssue[] = [];
  for (const { field, label } of REQUIRED_FIELDS) {
    const value = (shipment as any)[field];
    if (value === null || value === undefined || value === '') {
      issues.push({
        issueType: 'MISSING_REQUIRED_FIELD',
        severity: CRITICAL_FIELDS.includes(field) ? IssueSeverity.CRITICAL : IssueSeverity.HIGH,
        field,
        explanation: `${label} is missing from the shipment record.`,
        suggestedAction: `Provide ${label.toLowerCase()} before proceeding.`,
      });
    }
  }
  return issues;
};
