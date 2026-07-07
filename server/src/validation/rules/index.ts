import { ValidationRule } from './types';
import { requiredFieldsRule } from './required-fields.rule';
import { invoiceValueRule } from './invoice-value.rule';
import { hsCodeRule } from './hs-code.rule';
import { isoCodesRule } from './iso-codes.rule';
import { weightRule } from './weight.rule';
import { containerNumberRule } from './container-number.rule';
import { packagingRule } from './packaging.rule';
import { arrivalDateRule } from './arrival-date.rule';
import { documentMismatchRule } from './document-mismatch.rule';

export const ALL_VALIDATION_RULES: ValidationRule[] = [
  requiredFieldsRule,
  invoiceValueRule,
  hsCodeRule,
  isoCodesRule,
  weightRule,
  containerNumberRule,
  packagingRule,
  arrivalDateRule,
  documentMismatchRule,
];
