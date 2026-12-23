// How a yearly price is said (go-live fix 6). Pure: price.test.ts. The numbers come from Stripe (lib/billing.ts teamPrice).
export type TeamPrice = { cents: number; currency: string };

export const money = (p: TeamPrice, teams = 1) => {
  const cents = p.cents * teams;
  return new Intl.NumberFormat("en-US", { style: "currency", currency: p.currency.toUpperCase(), minimumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100);
};
export const perTeam = (p: TeamPrice) => `${money(p)} per team per year`;
export const todayTotal = (p: TeamPrice, teams: number) => `${teams} team${teams === 1 ? "" : "s"}: ${money(p, teams)} today, and the same each year until you cancel`;
