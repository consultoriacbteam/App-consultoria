import { describe, expect, it } from "vitest";
import { businessSchema, setupSchema } from "@/modules/settings/validation";
import { formatDate, formatMoney } from "@/lib/format";
import { initialPlans, initialStages, initialTargets, initialChannels } from "@/modules/settings/defaults";

describe("regras da fundação", () => {
  it("preserva os valores, as oito etapas e as metas do prompt", () => {
    expect(initialPlans.map(plan => plan.priceCents)).toEqual([27500, 50000]);
    expect(initialStages.map(stage => stage.name)).toEqual(["Aquisição", "Captação", "Qualificação", "Diagnóstico", "Apresentação", "Fechamento", "Onboarding", "Retenção"]);
    expect(initialTargets.find(target => target.metric === "contracted_cents")).toMatchObject({ minimum: 100000, maximum: 200000 });
    expect(initialChannels.reduce((sum, channel) => sum + (channel.targetPercent ?? 0), 0)).toBe(100);
  });
  it("usa o dia de Fortaleza mesmo quando UTC já mudou de dia", () => {
    expect(formatDate(new Date("2026-12-02T01:00:00Z"))).toBe("01/12/2026");
    expect(formatMoney(27500).replace(/\s/g, " ")).toBe("R$ 275,00");
  });
  it("rejeita nomes vazios e versão inválida", () => {
    expect(businessSchema.safeParse({ name: "  ", professionalName: "Pessoa", version: 1 }).success).toBe(false);
    expect(businessSchema.safeParse({ name: "Negócio", professionalName: "Pessoa", version: -1 }).success).toBe(false);
  });
  it("exige senha forte em comprimento e normaliza o e-mail", () => {
    const input = { name: "Consultoria", professionalName: "Responsável", email: "PESSOA@example.com", token: "x".repeat(64), password: "long-password-123" };
    expect(setupSchema.parse(input).email).toBe("pessoa@example.com");
    expect(setupSchema.safeParse({ ...input, password: "curta" }).success).toBe(false);
    expect(setupSchema.safeParse({ ...input, token: "curto" }).success).toBe(false);
  });
});
