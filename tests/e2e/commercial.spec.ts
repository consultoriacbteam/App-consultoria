import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { Client } from "pg";
import { localInput } from "../../src/modules/contacts/validation";

test("gestão comercial: cadastro, filtros, histórico, Kanban e ciclo seguro", async ({ page, request, browser }) => {
  test.setTimeout(120_000);
  const { databaseUrl } = JSON.parse(readFileSync(".local/e2e.json", "utf8"));
  const sql = new Client({ connectionString: databaseUrl });
  await sql.connect();
  try {
    await sql.query('DELETE FROM "RateLimit"');
    await page.goto("/leads");
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel("E-mail", { exact: true }).fill("foundation-test@example.invalid");
    await page.getByLabel("Senha", { exact: true }).fill("Only-for-isolated-tests-2026!");
    await page.getByRole("button", { name: "Entrar no meu CRM" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto("/leads/novo");
    await page.getByLabel("Nome completo *", { exact: true }).fill("Marina Teste Fase 2");
    await page.getByRole("button", { name: "Cadastrar lead" }).click();
    await expect(page).toHaveURL(/\/leads\/novo$/);
    expect((await sql.query('SELECT COUNT(*)::int AS count FROM "Contact"')).rows[0].count).toBe(0);
    await page.getByLabel("Telefone / WhatsApp").fill("(85) 99999-1234");
    await page.getByLabel("E-mail", { exact: true }).fill("marina@example.invalid");
    await page.getByLabel("Quem indicou?").fill("Indicação de teste");
    await page.getByLabel("Próxima ação *", { exact: true }).fill("Conversar sobre objetivos");
    await page.getByLabel("Data e hora da próxima ação *").fill(localInput(new Date(Date.now() + 86400000)));
    await page.getByRole("combobox", { name: "Prioridade *", exact: true }).selectOption("HOT");
    await page.getByText("Qualificação e negociação", { exact: false }).click();
    await page.getByRole("combobox", { name: "Objetivo principal", exact: true }).selectOption({ label: "Hipertrofia" });
    await page.getByLabel("Dificuldade atual").fill("Organizar os horários");
    await page.getByRole("combobox", { name: "Plano apresentado", exact: true }).selectOption({ label: "Mensal" });
    await page.getByLabel("Data da apresentação").fill(localInput(new Date(Date.now() - 60000)));
    await page.getByRole("button", { name: "Cadastrar lead" }).click();
    await expect(page.getByRole("heading", { name: "Marina Teste Fase 2", exact: true })).toBeVisible();
    const profileUrl = page.url();
    const row = (await sql.query('SELECT o.*, c."phoneNormalized" FROM "Opportunity" o JOIN "Contact" c ON c.id=o."contactId"')).rows[0];
    expect(row.phoneNormalized).toBe("5585999991234");
    expect(row.valueCents).toBe(27500);
    // The initial manual action is preserved; the presented offer now adds follow-ups.
    expect((await sql.query('SELECT COUNT(*)::int AS count FROM "CommercialTask" WHERE status=\'PENDING\' AND kind=\'MANUAL\'')).rows[0].count).toBe(1);
    // Even direct DB updates cannot violate the next-action invariant.
    await expect(sql.query('UPDATE "CommercialTask" SET status=\'COMPLETED\' WHERE "opportunityId"=$1', [row.id])).rejects.toMatchObject({ code: "23514" });

    await page.getByRole("button", { name: "Registrar interação com Marina Teste Fase 2", exact: true }).click();
    await page.getByLabel("Resumo da conversa").fill("Conversamos sobre a rotina e os objetivos.");
    await page.getByRole("button", { name: "Salvar no histórico" }).click();
    await expect(page.getByRole("status")).toContainText("Registro salvo");
    await page.getByRole("button", { name: "Fechar registro" }).click();
    await expect(page.locator(".timeline")).toContainText("Conversamos sobre a rotina");
    await page.getByRole("button", { name: "Registrar interação com Marina Teste Fase 2", exact: true }).click();
    await page.getByRole("combobox", { name: "Tipo de registro", exact: true }).selectOption("note");
    await page.getByLabel("Observação", { exact: true }).fill("Prefere conversar no fim da tarde.");
    await page.getByRole("button", { name: "Salvar no histórico" }).click();
    await expect(page.getByRole("status")).toContainText("Registro salvo");
    await page.getByRole("button", { name: "Fechar registro" }).click();

    await page.getByRole("link", { name: "Editar lead", exact: true }).click();
    await page.getByLabel("Nome completo *", { exact: true }).fill("Marina Teste Atualizada");
    await page.getByRole("button", { name: "Salvar lead", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Marina Teste Atualizada", exact: true })).toBeVisible();

    // Two tabs cannot silently overwrite each other's edits.
    const other = await page.context().newPage();
    await page.getByRole("link", { name: "Editar lead", exact: true }).click();
    await other.goto(`${profileUrl}/editar`);
    await expect(other.getByLabel("Nome completo *", { exact: true })).toHaveValue("Marina Teste Atualizada");
    await page.getByLabel("Dificuldade atual").fill("Rotina atualizada na primeira aba");
    await page.getByRole("button", { name: "Salvar lead", exact: true }).click();
    await expect(page).toHaveURL(profileUrl);
    await other.getByLabel("Dificuldade atual").fill("Alteração desatualizada");
    await other.getByRole("button", { name: "Salvar lead", exact: true }).click();
    await expect(other.locator("form [role=alert]")).toContainText("outra aba");
    await other.close();

    await page.goto("/leads?q=999991234&priority=HOT");
    await expect(page.getByRole("link", { name: "Marina Teste Atualizada", exact: true })).toBeVisible();
    await page.goto("/leads?priority=COLD");
    await expect(page.getByRole("heading", { name: "Nenhum lead para estes filtros." })).toBeVisible();
    await page.goto("/leads/novo");
    await page.getByLabel("Nome completo *", { exact: true }).fill("Possível duplicado");
    await page.getByLabel("Telefone / WhatsApp").fill("+55 85 99999-1234");
    await page.getByLabel("Próxima ação *", { exact: true }).fill("Verificar cadastro");
    await page.getByLabel("Data e hora da próxima ação *").fill(localInput(new Date(Date.now() + 86400000)));
    await page.getByRole("button", { name: "Cadastrar lead", exact: true }).click();
    await expect(page.getByText("Possíveis cadastros duplicados", { exact: true })).toBeVisible();
    await expect(page.getByLabel("Nome completo *", { exact: true })).toHaveValue("Possível duplicado");
    expect((await sql.query('SELECT COUNT(*)::int AS count FROM "Contact"')).rows[0].count).toBe(1);

    await page.goto("/pipeline");
    const handle = page.getByRole("button", { name: "Arrastar Marina Teste Atualizada", exact: true });
    const target = page.getByTestId("stage-capture");
    const start = await handle.boundingBox(), end = await target.boundingBox();
    if (!start || !end) throw new Error("Card e coluna precisam estar visíveis.");
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
    await page.mouse.down();
    await page.mouse.move(start.x + 20, start.y + 20, { steps: 3 });
    await page.mouse.move(end.x + end.width / 2, end.y + 140, { steps: 15 });
    await page.mouse.up();
    await expect(target.getByRole("link", { name: "Marina Teste Atualizada", exact: true })).toBeVisible();
    expect((await sql.query('SELECT COUNT(*)::int AS count FROM "StageHistory" WHERE "opportunityId"=$1', [row.id])).rows[0].count).toBe(2);
    await page.screenshot({ path: ".local/screenshots/pipeline-desktop.png", fullPage: true });
    await target.getByText("Mover etapa", { exact: true }).click();
    await target.getByRole("combobox", { name: "Alterar etapa", exact: true }).selectOption({ label: "Qualificação" });
    await expect(page.getByTestId("stage-qualification").getByRole("link", { name: "Marina Teste Atualizada", exact: true })).toBeVisible();

    await page.goto(profileUrl);
    await page.getByText("Concluir ação e definir a seguinte", { exact: true }).click();
    await page.getByLabel("Resultado da ação").fill("Objetivos e disponibilidade compreendidos");
    await page.getByLabel("Nova próxima ação", { exact: true }).fill("Agendar diagnóstico");
    await page.getByLabel("Prazo da nova ação", { exact: true }).fill(localInput(new Date(Date.now() + 2 * 86400000)));
    await page.getByRole("button", { name: "Concluir e agendar" }).click();
    await expect(page.locator(".timeline")).toContainText("Agendar diagnóstico");
    expect((await sql.query('SELECT COUNT(*)::int AS count FROM "CommercialTask" WHERE "opportunityId"=$1 AND title=$2 AND status=\'PENDING\'', [row.id, "Agendar diagnóstico"])).rows[0].count).toBe(1);
    expect((await sql.query('SELECT COUNT(*)::int AS count FROM "CommercialTask" WHERE "opportunityId"=$1 AND status=\'COMPLETED\'', [row.id])).rows[0].count).toBe(1);

    await page.getByText("Encerrar ou arquivar oportunidade", { exact: true }).click();
    await page.getByRole("combobox", { name: "O que deseja fazer?", exact: true }).selectOption("archive");
    await page.getByLabel("Conferi e confirmo esta alteração.").check();
    await page.getByRole("button", { name: "Confirmar alteração" }).click();
    await expect(page.locator(".profile-heading")).toContainText("Arquivada");
    expect((await sql.query('SELECT COUNT(*)::int AS count FROM "CommercialTask" WHERE "opportunityId"=$1 AND status=\'PENDING\'', [row.id])).rows[0].count).toBe(0);
    await page.goto("/leads?status=ARCHIVED");
    await page.getByRole("link", { name: "Marina Teste Atualizada", exact: true }).click();
    await page.getByText("Restaurar ou arquivar lead", { exact: true }).click();
    await page.getByLabel("Próxima ação ao reabrir").fill("Retomar diagnóstico");
    await page.getByLabel("Prazo ao reabrir").fill(localInput(new Date(Date.now() + 86400000)));
    await page.getByLabel("Conferi e confirmo esta alteração.").check();
    await page.getByRole("button", { name: "Confirmar alteração" }).click();
    await expect(page.locator(".profile-heading")).toContainText("Em aberto");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: ".local/screenshots/lead-mobile.png", fullPage: true, animations: "disabled" });
    expect(await page.locator("body").evaluate(el => el.scrollWidth <= window.innerWidth)).toBe(true);
    await page.goto("/leads");
    await expect(page.getByRole("link", { name: "Marina Teste Atualizada", exact: true })).toBeVisible();
    expect(await page.locator("body").evaluate(el => el.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: ".local/screenshots/leads-mobile.png", fullPage: true });
    await page.goto("/pipeline");
    expect(await page.locator("body").evaluate(el => el.scrollWidth <= window.innerWidth)).toBe(true);

    await page.goto(profileUrl);
    await page.getByText("Encerrar ou arquivar oportunidade", { exact: true }).click();
    await page.getByLabel("Motivo da perda").fill("Não deseja contratar neste momento");
    await page.getByLabel("A pessoa pediu para não receber novos contatos comerciais.").check();
    await page.getByLabel("Conferi e confirmo esta alteração.").check();
    await page.getByRole("button", { name: "Confirmar alteração" }).click();
    await expect(page.locator(".profile-heading")).toContainText("Perdida");
    await expect(page.getByText("Esta pessoa pediu para não receber novos contatos comerciais.", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Abrir WhatsApp" })).toHaveCount(0);
    expect((await sql.query('SELECT COUNT(*)::int AS count FROM "CommercialTask" WHERE "opportunityId"=$1 AND status=\'PENDING\'', [row.id])).rows[0].count).toBe(0);
    expect((await sql.query('SELECT COUNT(*)::int AS count FROM "CommercialEvent" WHERE "opportunityId"=$1', [row.id])).rows[0].count).toBeGreaterThan(10);
    const anonymous = await browser.newContext();
    const fresh = await anonymous.newPage();
    await fresh.goto(profileUrl);
    await expect(fresh).toHaveURL(/\/login$/);
    await anonymous.close();
    const denied = await request.get(`/leads/${row.contactId}/editar`);
    expect(denied.url()).toContain("/login");
  } finally { await sql.end(); }
});
