export function valuesDiffer(a: unknown, b: unknown): boolean {
  if (a === null || a === undefined || b === null || b === undefined) return false;
  const normalize = (v: unknown) => String(v).trim().toLowerCase();
  return normalize(a) !== normalize(b);
}
