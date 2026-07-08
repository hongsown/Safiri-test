import { describe, it, expect } from 'vitest';
import { isValidContainerNumber } from './container-number.util';

describe('isValidContainerNumber', () => {
  it('accepts the canonical ISO 6346 worked example (CSQU3054383)', () => {
    expect(isValidContainerNumber('CSQU3054383')).toBe(true);
  });

  it('rejects the same number with a wrong check digit', () => {
    expect(isValidContainerNumber('CSQU3054380')).toBe(false);
  });

  it('rejects strings that do not match the 4-letter + 7-digit shape', () => {
    expect(isValidContainerNumber('CSQU305438')).toBe(false);
    expect(isValidContainerNumber('csqu3054383')).toBe(false);
    expect(isValidContainerNumber('')).toBe(false);
  });
});
