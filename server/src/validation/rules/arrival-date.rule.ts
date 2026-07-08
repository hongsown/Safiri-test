import { IssueSeverity } from '../entities/validation-issue.entity';
import { ValidationRule } from './types';

const REVIEW_WINDOW_DAYS = 14;

export const arrivalDateRule: ValidationRule = (shipment) => {
  if (!shipment.arrivalDate) return [];
  const arrival = new Date(shipment.arrivalDate);
  if (Number.isNaN(arrival.getTime())) return [];

  const daysAgo = (Date.now() - arrival.getTime()) / (1000 * 60 * 60 * 24);
  if (daysAgo > REVIEW_WINDOW_DAYS) {
    return [{
      issueType: 'ARRIVAL_DATE_OUTSIDE_REVIEW_WINDOW',
      severity: IssueSeverity.HIGH,
      field: 'arrivalDate',
      explanation: `Arrival date (${shipment.arrivalDate}) is more than ${REVIEW_WINDOW_DAYS} days in the past and is overdue for review.`,
      suggestedAction: 'Escalate for immediate review; shipment is past the allowed processing window.',
    }];
  }
  return [];
};
