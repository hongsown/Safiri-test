import { describe, it, expect } from 'vitest';
import { toNumber } from './number.util';

describe('toNumber', () => {
  it('parses numeric strings (as returned by Postgres decimal columns)', () => {
    expect(toNumber('12750.50')).toBe(12750.5);
  });

  it('passes through numbers unchanged', () => {
    expect(toNumber(42)).toBe(42);
  });

  it('returns null for null, undefined, empty string, and non-numeric strings', () => {
    expect(toNumber(null)).toBeNull();
    expect(toNumber(undefined)).toBeNull();
    expect(toNumber('')).toBeNull();
    expect(toNumber('not-a-number')).toBeNull();
  });
});
