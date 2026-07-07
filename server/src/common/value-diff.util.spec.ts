import { describe, it, expect } from 'vitest';
import { valuesDiffer } from './value-diff.util';

describe('valuesDiffer', () => {
  it('treats loosely-equal values (case/whitespace/number-vs-string) as equal', () => {
    expect(valuesDiffer('CN', 'cn')).toBe(false);
    expect(valuesDiffer(' BlueRiver ', 'BlueRiver')).toBe(false);
    expect(valuesDiffer(12750, '12750')).toBe(false);
  });

  it('detects a real difference', () => {
    expect(valuesDiffer('CN', 'VN')).toBe(true);
  });

  it('treats null/undefined on either side as "not comparable" (no difference reported)', () => {
    expect(valuesDiffer(null, 'CN')).toBe(false);
    expect(valuesDiffer('CN', undefined)).toBe(false);
  });

  it('compares decimal-backed values numerically, ignoring trailing zeros / string-vs-number', () => {
    expect(valuesDiffer(48250, '48250.00')).toBe(false);
    expect(valuesDiffer('12750', 12750.0)).toBe(false);
    expect(valuesDiffer(48250, '48250.01')).toBe(true);
  });
});
