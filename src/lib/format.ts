export const TIMEZONE = "America/Fortaleza";

export function formatMoney(cents: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
}

export function formatDate(date: Date) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: TIMEZONE }).format(date);
}

export function formatToday(date = new Date()) {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: TIMEZONE, weekday: "long", day: "numeric", month: "long",
  }).format(date);
}
