import { localInput, parseLocalDate } from "@/modules/contacts/validation";
export const presets = { today: "Hoje", "7": "Últimos 7 dias", "30": "Últimos 30 dias", month: "Mês atual", previousMonth: "Mês anterior", "90": "Últimos 90 dias", year: "Ano atual", custom: "Personalizado" };
export type Filters = { period?: string; from?: string; to?: string; channel?: string; plan?: string; type?: string };
export const DAY = 86400000;
export function periodRange(input: Filters, now = new Date()) {
  const today = localInput(now, true), day = parseLocalDate(today)!;
  const key = input.period || "30";
  if (!Object.hasOwn(presets, key)) throw new Error("Período inválido.");
  let start = day, end = new Date(day.getTime() + DAY);
  if (["7", "30", "90"].includes(key)) start = new Date(end.getTime() - Number(key) * DAY);
  if (key === "month") start = parseLocalDate(today.slice(0, 7) + "-01")!;
  if (key === "year") start = parseLocalDate(today.slice(0, 4) + "-01-01")!;
  if (key === "previousMonth") { end = parseLocalDate(today.slice(0, 7) + "-01")!; start = parseLocalDate(localInput(new Date(end.getTime() - DAY), true).slice(0,7) + "-01")!; }
  if (key === "custom") {
    const a = parseLocalDate(input.from || ""), b = parseLocalDate(input.to || "");
    if (!a || !b || input.from?.length !== 10 || input.to?.length !== 10 || a > b || b > day || (b.getTime() - a.getTime()) / DAY > 1095) throw new Error("Informe datas válidas, sem futuro, em um intervalo de até três anos.");
    start = a; end = new Date(b.getTime() + DAY);
  }
  if (input.type && !["all", "new", "renewal"].includes(input.type)) throw new Error("Tipo de contratação inválido.");
  const previousEnd = start, previousStart = new Date(start.getTime() - (end.getTime() - start.getTime()));
  return { start, end, previousStart, previousEnd, cutoff: now, key, label: `${localInput(start,true)} a ${localInput(new Date(end.getTime()-DAY),true)}`, days: Math.round((end.getTime()-start.getTime())/DAY) };
}
export type Period = ReturnType<typeof periodRange>;
export function percent(n: number, d: number) { return d === 0 ? null : n / d * 100; }
export function comparison(current: number | null, previous: number | null, rate = false) {
  if (current === null || previous === null) return "Sem base comparável";
  const delta = current - previous;
  if (rate) return `${delta >= 0 ? "+" : ""}${delta.toFixed(1)} p.p.`;
  if (previous === 0) return current === 0 ? "Sem base no período anterior" : `Anterior: 0 · variação absoluta: +${current.toLocaleString("pt-BR")}`;
  return `${delta >= 0 ? "+" : ""}${(delta / Math.abs(previous) * 100).toFixed(1)}% vs. anterior`;
}
export function simulate(revenueCents: number, ticketCents: number, conversionPercent: number, days: number, renewalsCents = 0) {
  if (![revenueCents, ticketCents, conversionPercent, days, renewalsCents].every(Number.isFinite) || revenueCents < 0 || renewalsCents < 0 || ticketCents <= 0 || conversionPercent <= 0 || conversionPercent > 100 || days < 1 || !Number.isInteger(days)) throw new Error("Informe valores positivos, conversão entre 0 e 100% e dias inteiros.");
  const newRevenue = Math.max(0, revenueCents - renewalsCents), sales = Math.ceil(newRevenue / ticketCents), leads = Math.ceil(sales / (conversionPercent/100));
  return { newRevenue, sales, leads, weeklySales: Math.ceil(sales * Math.min(7,days) / days), weeklyLeads: Math.ceil(leads * Math.min(7,days) / days) };
}
