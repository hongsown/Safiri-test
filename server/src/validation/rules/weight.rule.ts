import { IssueSeverity } from '../entities/validation-issue.entity';
import { ValidationRule } from './types';
import { toNumber } from '../../common/number.util';

export const weightRule: ValidationRule = (shipment) => {
  const gross = toNumber(shipment.grossWeightKg);
  const net = toNumber(shipment.netWeightKg);
  if (gross === null || net === null) return [];

  if (gross < net) {
    return [{
      issueType: 'GROSS_WEIGHT_BELOW_NET_WEIGHT',
      severity: IssueSeverity.CRITICAL,
      field: 'grossWeightKg',
      explanation: `Gross weight (${gross}kg) is lower than net weight (${net}kg), which is physically impossible.`,
      suggestedAction: 'Re-check the weight figures on the source documents and correct the shipment record.',
    }];
  }
  return [];
};
