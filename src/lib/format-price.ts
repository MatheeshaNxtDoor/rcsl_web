/**
 * Formats a price with thousands separators and fixed decimals.
 * Accepts the string amounts returned by the HQ API ("4728.97")
 * as well as plain numbers. Returns "4,728.97".
 */
export function formatPrice(
  amount: number | string | null | undefined,
  fractionDigits = 2,
): string {
  if (amount === null || amount === undefined) return '';

  const value = typeof amount === 'string' ? parseFloat(amount) : amount;

  if (Number.isNaN(value)) return String(amount);

  return value.toLocaleString('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}
