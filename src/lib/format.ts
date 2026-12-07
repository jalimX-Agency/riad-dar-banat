// Deterministic on server and client: Intl.NumberFormat grouping differs
// between Node and browsers (space characters), which breaks hydration.
export function formatPrice(amount: number, currency: string, locale: string) {
  const grouped = Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, locale === "fr" ? " " : locale === "es" ? "." : ",");
  const label = currency === "EUR" ? "€" : currency;
  return locale === "en" ? `${label}${grouped}` : `${grouped} ${label}`;
}
