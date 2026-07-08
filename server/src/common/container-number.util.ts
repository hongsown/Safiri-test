const CONTAINER_NUMBER_REGEX = /^[A-Z]{4}\d{7}$/;

const LETTER_VALUES: Record<string, number> = (() => {
  const skip = new Set([11, 22, 33]);
  const values: Record<string, number> = {};
  let value = 10;
  for (let i = 0; i < 26; i++) {
    while (skip.has(value)) value++;
    values[String.fromCharCode(65 + i)] = value;
    value++;
  }
  return values;
})();

function computeCheckDigit(first10: string): number {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = first10[i];
    const digitValue = /[A-Z]/.test(ch) ? LETTER_VALUES[ch] : parseInt(ch, 10);
    sum += digitValue * Math.pow(2, i);
  }
  const remainder = sum % 11;
  return remainder === 10 ? 0 : remainder;
}

export function isValidContainerNumber(containerNumber: string): boolean {
  if (!CONTAINER_NUMBER_REGEX.test(containerNumber)) return false;
  const expected = computeCheckDigit(containerNumber.slice(0, 10));
  const actual = parseInt(containerNumber[10], 10);
  return expected === actual;
}
