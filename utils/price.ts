/** "Item total: $39.98" -> 39.98 */
export function parsePrice(text: string): number {
  const match = /\$(\d+(?:\.\d{1,2})?)/.exec(text);
  if (!match?.[1]) throw new Error(`No price found in "${text}"`);
  return Number(match[1]);
}

export function formatPrice(amount: number): string {
  return `$${amount.toFixed(2)}`;
}
