import { IssueSeverity } from '../entities/validation-issue.entity';
import { RuleIssue, ValidationRule } from './types';
import { ISO_3166_COUNTRIES, ISO_4217_CURRENCIES } from '../../common/iso-lookup';

export const isoCodesRule: ValidationRule = (shipment) => {
  const issues: RuleIssue[] = [];

  if (shipment.countryOfOrigin && !ISO_3166_COUNTRIES.has(shipment.countryOfOrigin.toUpperCase())) {
    issues.push({
      issueType: 'UNRECOGNIZED_COUNTRY_CODE',
      severity: IssueSeverity.MEDIUM,
      field: 'countryOfOrigin',
      explanation: `"${shipment.countryOfOrigin}" is not in the known ISO 3166 country code list (mocked snapshot, may be incomplete).`,
      suggestedAction: 'Confirm the ISO 3166 alpha-2 country code and correct if needed.',
    });
  }

  if (shipment.currency && !ISO_4217_CURRENCIES.has(shipment.currency.toUpperCase())) {
    issues.push({
      issueType: 'UNRECOGNIZED_CURRENCY_CODE',
      severity: IssueSeverity.MEDIUM,
      field: 'currency',
      explanation: `"${shipment.currency}" is not in the known ISO 4217 currency code list (mocked snapshot, may be incomplete).`,
      suggestedAction: 'Confirm the ISO 4217 currency code and correct if needed.',
    });
  }

  return issues;
};
