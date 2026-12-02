import { describe, it, expect } from "vitest";
import { cadenceDate, dayWindow, renderMessage } from "@/modules/productivity/rules";
import { initialMessages, cadenceSteps } from "@/modules/productivity/defaults";
describe("produtividade", () => {
  it("agenda dias corridos preservando o horário em viradas de mês", () => {
    const presented = new Date("2026-01-30T13:30:00Z");
    expect(cadenceDate(presented, 2).toISOString()).toBe("2026-02-01T13:30:00.000Z");
    expect(cadenceDate(presented, 14).toISOString()).toBe("2026-02-13T13:30:00.000Z");
    expect(cadenceSteps.map(s => s.day)).toEqual([2, 5, 7, 14]);
  });
  it("define hoje pelo fuso de Fortaleza, sem perder os limites do dia", () => {
    const range = dayWindow(new Date("2026-12-02T01:30:00Z"));
    expect(range.start.toISOString()).toBe("2026-12-01T03:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-12-02T03:00:00.000Z");
  });
  it("oferece dez categorias e substitui somente campos conhecidos", () => {
    expect(new Set(initialMessages.map(t => t.category)).size).toBe(10);
    expect(renderMessage("Oi, {nome}. Aqui é {negocio}. {outro}", { name: "Ana $&", business: "Minha consultoria" })).toBe("Oi, Ana $&. Aqui é Minha consultoria. {outro}");
  });
});
