import { Shipment } from '../../shipments/entities/shipment.entity';
import { Document } from '../../documents/entities/document.entity';
import { IssueSeverity } from '../entities/validation-issue.entity';

export interface RuleIssue {
  issueType: string;
  severity: IssueSeverity;
  field: string | null;
  explanation: string;
  suggestedAction: string;
}

export type ValidationRule = (shipment: Shipment, latestDocument: Document | null) => RuleIssue[];
