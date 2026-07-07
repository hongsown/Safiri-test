import { toNumber } from './number.util';

export function valuesDiffer(a: unknown, b: unknown): boolean {
  if (a === null || a === undefined || b === null || b === undefined) return false;

  // Postgres decimal columns round-trip as strings (e.g. "48250.00"), while
  // document JSON supplies plain numbers (e.g. 48250). Compare numerically
  // when both sides parse as numbers so that's not reported as a mismatch.
  if (typeof a === 'number' || typeof a === 'string') {
    const numericA = toNumber(a as string | number);
    const numericB = toNumber(b as string | number);
    if (numericA !== null && numericB !== null) return numericA !== numericB;
  }

  const normalize = (v: unknown) => String(v).trim().toLowerCase();
  return normalize(a) !== normalize(b);
}
