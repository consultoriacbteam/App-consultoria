import { localInput, parseLocalDate } from "@/modules/contacts/validation";
export function dayWindow(now = new Date()) {
  const start = parseLocalDate(localInput(now, true))!;
  return { start, end: new Date(start.getTime() + 86400000) };
}
export function cadenceDate(presentedAt: Date, day: number) {
  // Fortaleza is UTC-03 with no DST. Calendar days retain the presentation hour.
  return new Date(presentedAt.getTime() + day * 86400000);
}
export function renderMessage(body: string, values: { name: string; business: string }) {
  return body.replace(/\{nome\}/g, () => values.name).replace(/\{negocio\}/g, () => values.business);
}
