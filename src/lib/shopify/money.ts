import type { Money } from './types';
// Campaign name on the badge of discounted products; change it per promotion, or '' for just the percentage.
export const saleLabel = 'Black Friday';
export function formatMoney(money: Money, quantity = 1) {
  return new Intl.NumberFormat('nl-NL', {style:'currency',currency:money.currencyCode}).format(Number(money.amount)*quantity);
}
