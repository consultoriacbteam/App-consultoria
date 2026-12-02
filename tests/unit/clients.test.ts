import { describe, it, expect } from "vitest";
import { calendarEnd, contractState, finances } from "@/modules/clients/rules";
import { saleSchema, paymentSchema } from "@/modules/clients/validation";
describe("contratos e recebimentos", () => {
  it("usa meses de calendário e ajusta fim de mês", () => {
    expect(calendarEnd("2026-01-31", 1)).toBe("2026-02-28");
    expect(calendarEnd("2028-01-31", 1)).toBe("2028-02-29");
    expect(calendarEnd("2026-11-30", 3)).toBe("2027-02-28");
  });
  it("separa valor contratado, recebimentos, estornos e saldo", () => {
    expect(finances(50000, [{ kind: "RECEIPT", amountCents: 25000 }])).toMatchObject({ net: 25000, balance: 25000, status: "Parcialmente pago" });
    expect(finances(50000, [{ kind: "RECEIPT", amountCents: 50000 }]).status).toBe("Pago");
    expect(finances(50000, [{ kind: "RECEIPT", amountCents: 50000 }, { kind: "REFUND", amountCents: 10000 }])).toMatchObject({ net: 40000, balance: 10000, status: "Parcialmente estornado" });
    expect(finances(50000, [{ kind: "RECEIPT", amountCents: 50000 }, { kind: "REFUND", amountCents: 50000 }]).status).toBe("Estornado");
    expect(finances(50000, []).status).toBe("Pendente");
  });
  it("classifica vigência pelo dia de Fortaleza, incluindo o último dia", () => {
    const c = { startsAt: new Date("2026-12-01T03:00Z"), endsAt: new Date("2027-01-01T03:00Z"), canceledAt: null };
    expect(contractState(c, 7, new Date("2026-12-01T02:59Z"))).toBe("Aguardando início");
    expect(contractState(c, 7, new Date("2026-12-02T12:00Z"))).toBe("Vigente");
    expect(contractState(c, 7, new Date("2027-01-02T02:59Z"))).toBe("Próximo do vencimento");
    expect(contractState(c, 7, new Date("2027-01-02T03:00Z"))).toBe("Encerrado");
    expect(contractState({ ...c, canceledAt: new Date() })).toBe("Cancelado");
  });
  it("exige confirmação e rejeita dados incompletos", () => {
    expect(saleSchema.safeParse({ confirm: "off" }).success).toBe(false);
    expect(paymentSchema.safeParse({ amount: "-10", confirm: "on" }).success).toBe(false);
  });
});
