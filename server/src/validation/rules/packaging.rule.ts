import { IssueSeverity } from '../entities/validation-issue.entity';
import { ValidationRule } from './types';

export const packagingRule: ValidationRule = (shipment) => {
  const isWood = !!shipment.packagingType && /wood/i.test(shipment.packagingType);
  if (isWood && shipment.ispm15Certified !== true) {
    return [{
      issueType: 'WOOD_PACKAGING_MISSING_CERTIFICATION',
      severity: IssueSeverity.HIGH,
      field: 'ispm15Certified',
      explanation: `Packaging type "${shipment.packagingType}" indicates wood packaging, but ISPM-15 certification is not confirmed.`,
      suggestedAction: 'Obtain ISPM-15 certification documentation before customs submission.',
    }];
  }
  return [];
};
