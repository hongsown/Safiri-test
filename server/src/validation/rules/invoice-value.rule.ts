import { IssueSeverity } from '../entities/validation-issue.entity';
import { ValidationRule } from './types';
import { toNumber } from '../../common/number.util';

const SUSPICIOUS_THRESHOLD = 10_000_000;

export const invoiceValueRule: ValidationRule = (shipment) => {
  const value = toNumber(shipment.invoiceValue);
  if (value === null) return [];

  if (value <= 0) {
    return [{
      issueType: 'INVALID_INVOICE_VALUE',
      severity: IssueSeverity.CRITICAL,
      field: 'invoiceValue',
      explanation: `Invoice value (${value}) must be greater than zero.`,
      suggestedAction: 'Correct the invoice value from the commercial invoice.',
    }];
  }

  if (value > SUSPICIOUS_THRESHOLD) {
    return [{
      issueType: 'SUSPICIOUS_INVOICE_VALUE',
      severity: IssueSeverity.MEDIUM,
      field: 'invoiceValue',
      explanation: `Invoice value (${value}) exceeds the $${SUSPICIOUS_THRESHOLD.toLocaleString()} review threshold and should be manually confirmed.`,
      suggestedAction: 'Confirm the invoice value against the commercial invoice and buyer/seller agreement.',
    }];
  }

  return [];
};
