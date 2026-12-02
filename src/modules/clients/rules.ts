import { localInput, parseLocalDate } from "@/modules/contacts/validation";
export const onboarding = ["Registrar contratação", "Confirmar pagamento ou registrar a situação financeira", "Enviar mensagem de boas-vindas", "Coletar informações necessárias", "Explicar o funcionamento da consultoria", "Organizar o início do acompanhamento", "Registrar datas importantes"];
export const objections = ["Financeira", "Falta de confiança", "Falta de clareza", "Falta de prioridade", "Momento inadequado", "Outros"];
export const methods = ["Pix", "Cartão", "Transferência", "Dinheiro", "Boleto", "Outro"];
export function calendarEnd(start: string, months: number) {
  const [y, m, d] = start.split("-").map(Number);
  const target = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d, last));
  return target.toISOString().slice(0, 10);
}
export function contractState(c: { startsAt: Date; endsAt: Date; canceledAt: Date | null }, days = 7, now = new Date()) {
  if (c.canceledAt) return "Cancelado";
  const today = localInput(now, true);
  if (localInput(c.startsAt, true) > today) return "Aguardando início";
  if (localInput(c.endsAt, true) < today) return "Encerrado";
  if (c.endsAt.getTime() <= parseLocalDate(today)!.getTime() + days * 86400000) return "Próximo do vencimento";
  return "Vigente";
}
export function finances(value: number, entries: { kind: string; amountCents: number }[]) {
  const received = entries.filter(p => p.kind === "RECEIPT").reduce((a, p) => a + p.amountCents, 0);
  const refunded = entries.filter(p => p.kind === "REFUND").reduce((a, p) => a + p.amountCents, 0);
  const net = received - refunded;
  const status = refunded > 0 ? net === 0 ? "Estornado" : "Parcialmente estornado" : net >= value && (value === 0 || received > 0) ? "Pago" : net > 0 ? "Parcialmente pago" : "Pendente";
  return { received, refunded, net, balance: Math.max(0, value - net), status };
}
