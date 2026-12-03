// Deterministic on server and client: Intl.NumberFormat grouping differs
// between Node and browsers (space characters), which breaks hydration.
export function formatPrice(amount: number, currency: string, locale: string) {
  const grouped = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, locale === "fr" ? " " : ",");
  return locale === "fr" ? `${grouped} ${currency}` : `${currency} ${grouped}`;
}
