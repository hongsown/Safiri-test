import { IssueSeverity } from '../entities/validation-issue.entity';
import { ValidationRule } from './types';
import { isValidContainerNumber } from '../../common/container-number.util';

export const containerNumberRule: ValidationRule = (shipment) => {
  if (!shipment.containerNumber) return [];
  // Normalize case here (forgiving of lowercase/mixed-case input); the util itself
  // stays strict ISO 6346 and does not lowercase/uppercase on the caller's behalf.
  if (!isValidContainerNumber(shipment.containerNumber.toUpperCase())) {
    return [{
      issueType: 'INVALID_CONTAINER_NUMBER_FORMAT',
      severity: IssueSeverity.MEDIUM,
      field: 'containerNumber',
      explanation: `"${shipment.containerNumber}" does not pass ISO 6346 format/check-digit validation.`,
      suggestedAction: 'Re-check the container number against the carrier documentation.',
    }];
  }
  return [];
};
