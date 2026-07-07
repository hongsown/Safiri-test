import { IssueSeverity } from '../entities/validation-issue.entity';
import { ValidationRule } from './types';

const HS_CODE_REGEX = /^\d{4}(\.\d{2}){0,2}$/;

export const hsCodeRule: ValidationRule = (shipment) => {
  if (!shipment.hsCode) return [];
  if (!HS_CODE_REGEX.test(shipment.hsCode)) {
    return [{
      issueType: 'INVALID_HS_CODE_FORMAT',
      severity: IssueSeverity.HIGH,
      field: 'hsCode',
      explanation: `HS code "${shipment.hsCode}" does not match the expected format (e.g. "8413.70").`,
      suggestedAction: 'Verify the HS code against the WCO Harmonized System nomenclature and correct it.',
    }];
  }
  return [];
};
