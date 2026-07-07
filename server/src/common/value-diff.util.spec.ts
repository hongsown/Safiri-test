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

  it('does not treat non-numeric strings sharing a leading digit run as numerically equal', () => {
    // parseFloat only reads the leading numeric prefix ("2026-06-20" -> 2026),
    // so a naive numeric coercion would wrongly call these equal.
    expect(valuesDiffer('2026-06-20', '2026-06-25')).toBe(true);
    expect(valuesDiffer('20 pallets of steel', '20 boxes of aluminum')).toBe(true);
  });

  it('still treats case-differing strings as equal (string path unchanged)', () => {
    expect(valuesDiffer('CN', 'cn')).toBe(false);
  });
});
