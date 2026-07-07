import { toNumber } from './number.util';

const STRICTLY_NUMERIC = /^-?\d+(\.\d+)?$/;

function isStrictlyNumeric(v: unknown): v is string | number {
  if (typeof v === 'number') return true;
  if (typeof v === 'string') return STRICTLY_NUMERIC.test(v.trim());
  return false;
}

export function valuesDiffer(a: unknown, b: unknown): boolean {
  if (a === null || a === undefined || b === null || b === undefined) return false;

  // Postgres decimal columns round-trip as strings (e.g. "48250.00"), while
  // document JSON supplies plain numbers (e.g. 48250). Compare numerically
  // when both sides are fully numeric (not just leading-digit prefixes like
  // dates "2026-06-20" or free text "20 pallets...") so that's not reported
  // as a mismatch, while genuinely different non-numeric values still are.
  if (isStrictlyNumeric(a) && isStrictlyNumeric(b)) {
    const numericA = toNumber(a);
    const numericB = toNumber(b);
    if (numericA !== null && numericB !== null) return numericA !== numericB;
  }

  const normalize = (v: unknown) => String(v).trim().toLowerCase();
  return normalize(a) !== normalize(b);
}
