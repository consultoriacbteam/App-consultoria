import { describe, it, expect } from "vitest";
import { moneyToCents, normalizePhone, parseLocalDate, localInput, leadSchema } from "@/modules/contacts/validation";
import { buildFilter } from "@/modules/contacts/queries";

describe("gestão comercial", () => {
  it("normaliza telefones brasileiros sem duplicar o código do país", () => {
    expect(normalizePhone("(85) 99999-1234")).toBe("5585999991234");
    expect(normalizePhone("+55 85 99999-1234")).toBe("5585999991234");
    expect(normalizePhone("")).toBeNull();
  });
  it("converte BRL para centavos sem erros de arredondamento", () => {
    expect(moneyToCents("1.250,35")).toBe(125035);
    expect(moneyToCents("275,10")).toBe(27510);
    expect(moneyToCents("500.99")).toBe(50099);
    expect(moneyToCents("1.000")).toBe(100000);
    expect(moneyToCents("-10")).toBeNaN();
    expect(moneyToCents("abc")).toBeNaN();
  });
  it("rejeita datas impossíveis e preserva o fuso de Fortaleza", () => {
    expect(parseLocalDate("2026-02-30")).toBeNull();
    expect(parseLocalDate("2026-12-01T25:00")).toBeNull();
    expect(parseLocalDate("2026-12-01T10:30")?.toISOString()).toBe("2026-12-01T13:30:00.000Z");
    expect(localInput("2026-12-02T01:00:00Z")).toBe("2026-12-01T22:00");
  });
  it("exige próxima ação e oferta com plano/data coerentes", () => {
    const uuid = "6b916ac0-27e1-4f83-a742-728b13a6fed5";
    const input = { id: uuid, name: "Pessoa teste", enteredAt: "2026-01-01", channelId: uuid, stageId: uuid, priority: "WARM", nextAction: "Conversar sobre objetivos", nextAt: "2026-12-05T10:00" };
    expect(leadSchema.safeParse(input).success).toBe(true);
    expect(leadSchema.safeParse({ ...input, nextAction: "" }).success).toBe(false);
    expect(leadSchema.safeParse({ ...input, planId: uuid }).success).toBe(false);
    expect(leadSchema.safeParse({ ...input, enteredAt: "2099-01-01" }).success).toBe(false);
  });
  it("limita a busca ao negócio e inclui integralmente a data final", () => {
    const filter = buildFilter("business-a", { from: "2026-12-01", to: "2026-12-01", q: "(85) 99999-1234" });
    expect(filter.error).toBe("");
    expect(filter.where.businessId).toBe("business-a");
    expect(filter.where.contact).toMatchObject({ enteredAt: { gte: new Date("2026-12-01T03:00:00Z"), lt: new Date("2026-12-02T03:00:00Z") } });
    expect(buildFilter("business-a", { from: "2026-12-05", to: "2026-12-01" }).error).not.toBe("");
  });
});
