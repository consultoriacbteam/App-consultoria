import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { Client } from "pg";
import { localInput } from "../../src/modules/contacts/validation";
test("clientes: contratação, pagamentos, onboarding, renovação e cancelamento", async ({ page, browser }) => {
  test.setTimeout(120000);
  const { databaseUrl } = JSON.parse(readFileSync(".local/e2e.json", "utf8"));
  const sql = new Client({ connectionString: databaseUrl }); await sql.connect();
  try {
    await sql.query('DELETE FROM "RateLimit"');
    await page.goto("/login");
    await page.getByLabel("E-mail", { exact: true }).fill("foundation-test@example.invalid");
    await page.getByLabel("Senha", { exact: true }).fill("Only-for-isolated-tests-2026!");
    await page.getByRole("button", { name: "Entrar no meu CRM" }).click();
    await expect(page).toHaveURL(/dashboard$/);
    await page.goto("/leads/novo");
    await page.getByLabel("Nome completo *", { exact: true }).fill("Cliente Jornada Fase 4");
    await page.getByLabel("Telefone / WhatsApp").fill("85966665555");
    await page.getByLabel("Próxima ação *", { exact: true }).fill("Confirmar contratação");
    await page.getByLabel("Data e hora da próxima ação *").fill(localInput(new Date(Date.now()+86400000)));
    await page.getByRole("button", { name: "Cadastrar lead" }).click();
    await expect(page.getByRole("heading", { name: "Cliente Jornada Fase 4", exact: true })).toBeVisible();
    const profile = page.url();
    await page.getByText("Registrar objeção e resposta", { exact: true }).click();
    await page.getByLabel("Categoria da objeção").selectOption("Financeira");
    await page.getByLabel("Objeção apresentada").fill("Solicitou pagamento em duas partes");
    await page.getByLabel("Resposta apresentada").fill("Condições registradas para análise");
    await page.getByLabel("Resultado da negociação").fill("Concordou com a contratação");
    await page.getByRole("button", { name: "Salvar objeção" }).click();
    await expect(page.locator(".timeline")).toContainText("Concordou com a contratação");
    await page.getByRole("link", { name: "Confirmar contratação", exact: true }).click();
    await page.getByLabel("Plano contratado", { exact: true }).selectOption({ label: "Trimestral" });
    await expect(page.getByLabel("Valor contratado (R$)")).toHaveValue("500,00");
    await page.getByLabel("Início da vigência").fill("2026-09-30");
    await expect(page.getByLabel("Encerramento da vigência")).toHaveValue("2026-12-30");
    // Deliberately adjust end before confirmation to exercise a due reminder.
    await page.getByLabel("Encerramento da vigência").fill(localInput(new Date(), true));
    await page.getByLabel("Conferi plano, valor e datas e confirmo a contratação.").check();
    await page.getByRole("button", { name: "Confirmar contratação", exact: true }).click();
    await expect(page).toHaveURL(/\/contratos\/[\w-]+$/);
    const contractUrl = page.url(), contractId = contractUrl.split("/").pop()!;
    await expect(page.getByRole("heading", { name: "Pagamentos · Pendente", exact: true })).toBeVisible();
    await expect(page.getByRole("progressbar", { name: "Progresso do onboarding" })).toHaveAttribute("value", "1");
    const record = async (amount: string, kind = "RECEIPT") => {
      const section = page.locator(".finance-panel");
      if (!await section.getByLabel("Valor da movimentação (R$)").isVisible()) await section.getByText("Registrar recebimento ou estorno", { exact: true }).click();
      await section.getByLabel("Movimentação", { exact: true }).selectOption(kind);
      await section.getByLabel("Valor da movimentação (R$)").fill(amount);
      await section.getByLabel("Confirmo o registro desta movimentação financeira.").check();
      await section.getByRole("button", { name: "Registrar movimentação", exact: true }).click();
    };
    await record("250,00");
    await expect(page.getByRole("heading", { name: "Pagamentos · Parcialmente pago", exact: true })).toBeVisible();
    const balance = page.locator(".finance-panel .financial-grid > div").filter({ hasText: "Saldo pendente" });
    await expect(balance).toContainText("250,00");
    await record("250,00");
    await expect(page.getByRole("heading", { name: "Pagamentos · Pago", exact: true })).toBeVisible();
    await record("100,00", "REFUND");
    await expect(page.getByRole("heading", { name: "Pagamentos · Parcialmente estornado", exact: true })).toBeVisible();
    await expect(balance).toContainText("100,00");
    const clientId = (await sql.query('SELECT "clientId" FROM "Contract" WHERE id=$1',[contractId])).rows[0].clientId;
    await page.goto("/tarefas?view=late&kind=ONBOARDING");
    await expect(page.locator("article.task-card")).toHaveCount(6);
    await page.goto(contractUrl);
    for (let i = 1; i < 7; i++) {
      const step = page.locator(".onboarding-list > li").nth(i);
      await step.getByText("Atualizar atividade", { exact: true }).click();
      await step.getByLabel("Resultado / observações").fill(`Etapa ${i+1} conferida com a cliente`);
      await step.getByRole("button", { name: "Salvar atividade", exact: true }).click();
      await expect(page.getByRole("progressbar", { name: "Progresso do onboarding" })).toHaveAttribute("value", String(i+1));
    }
    await page.goto("/renovacoes");
    await expect(page.getByRole("heading", { name: "Cliente Jornada Fase 4", exact: true })).toBeVisible();
    await page.getByText("Atualizar atividade", { exact: true }).click();
    await page.getByLabel("Resultado / observações").fill("Cliente deseja renovar");
    await page.getByRole("button", { name: "Salvar atividade" }).click();
    await expect(page.getByRole("heading", { name: "Cliente Jornada Fase 4", exact: true })).toHaveCount(0);
    await page.goto(contractUrl);
    await page.getByText("Confirmar nova renovação", { exact: true }).click();
    await page.getByLabel("Valor contratado (R$)").fill("300,00");
    await page.getByLabel("Conferi plano, valor e datas e confirmo a contratação.").check();
    await page.getByRole("button", { name: "Confirmar renovação", exact: true }).click();
    await expect(page).not.toHaveURL(contractUrl);
    await expect(page.getByRole("link", { name: "Contrato anterior", exact: true })).toHaveAttribute("href", `/contratos/${contractId}`);
    const renewalUrl = page.url();
    expect((await sql.query('SELECT COUNT(*)::int AS count FROM "Client" WHERE id=$1',[clientId])).rows[0].count).toBe(1);
    expect((await sql.query('SELECT "valueCents" FROM "Contract" WHERE id=$1',[contractId])).rows[0].valueCents).toBe(50000);
    await page.goto(`/clientes/${clientId}`);
    await expect(page.locator(".contract-card")).toHaveCount(2);
    await expect(page.locator(".timeline")).toContainText("Solicitou pagamento em duas partes");
    expect(await page.locator(".timeline li > div:last-child").first().evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThan(200);
    await page.screenshot({ path: ".local/screenshots/client-desktop.png", fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    for (const route of ["/clientes", "/vendas", "/contratos", "/renovacoes?view=all", `/clientes/${clientId}`, renewalUrl]) {
      await page.goto(route); await expect(page.locator("main h1")).toBeVisible();
      expect(await page.locator("body").evaluate(el => el.scrollWidth <= window.innerWidth)).toBe(true);
    }
    await page.screenshot({ path: ".local/screenshots/contract-mobile.png", fullPage: true });
    await page.getByText("Cancelar contrato", { exact: true }).click();
    await page.getByLabel("Motivo do cancelamento").fill("Cancelamento solicitado pela cliente");
    await page.getByLabel("Confirmo o cancelamento deste contrato.").check();
    await page.getByRole("button", { name: "Confirmar cancelamento", exact: true }).click();
    await expect(page.getByText("Cancelamento: Cancelamento solicitado pela cliente", { exact: true })).toBeVisible();
    await page.goto(profile); await expect(page.locator(".profile-heading")).toContainText("Ganha");
    const anonymous = await browser.newContext(); const fresh = await anonymous.newPage();
    for(const route of [contractUrl, `/clientes/${clientId}`, "/vendas", "/renovacoes"]) { await fresh.goto(route); await expect(fresh).toHaveURL(/login$/); }
    await anonymous.close();
  } finally { await sql.end(); }
});
