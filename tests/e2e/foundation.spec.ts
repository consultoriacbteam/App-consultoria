import { test, expect } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";
import { Client } from "pg";

const email = "foundation-test@example.invalid";
const password = "Only-for-isolated-tests-2026!";

test("fundação: acesso, persistência, isolamento, navegação e mobile", async ({ page, request, browser }) => {
  const { token, databaseUrl } = JSON.parse(readFileSync(".local/e2e.json", "utf8"));
  const sql = new Client({ connectionString: databaseUrl });
  await sql.connect();
  try {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);
    const signup = await request.post("/api/auth/sign-up/email", { data: { name: "Intruso", email, password }, headers: { Origin: "http://localhost:3100" } });
    expect(signup.ok()).toBe(false);
    await page.goto("/setup?token=invalid");
    await expect(page.getByRole("heading", { name: "Primeiro acesso protegido" })).toBeVisible();
    await page.goto(`/setup?token=${token}`);
    await page.getByLabel("Seu nome", { exact: true }).fill("Pessoa de Teste");
    await page.getByLabel("Nome do negócio").fill("Consultoria de Teste");
    await page.getByLabel("E-mail de acesso").fill(email);
    await page.getByLabel("Crie sua senha").fill(password);
    await page.getByLabel("Confirme sua senha").fill(password);
    await page.getByRole("button", { name: "Criar meu espaço" }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect((await sql.query('SELECT COUNT(*)::int AS count FROM "User"')).rows[0].count).toBe(1);
    expect((await sql.query('SELECT COUNT(*)::int AS count FROM "Plan"')).rows[0].count).toBe(2);
    expect((await sql.query('SELECT COUNT(*)::int AS count FROM "PipelineStage"')).rows[0].count).toBe(8);
    const hash = (await sql.query('SELECT password FROM "Account"')).rows[0].password;
    expect(hash).not.toBe(password);
    await page.goto(`/setup?token=${token}`);
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel("E-mail", { exact: true }).fill(email);
    await page.getByLabel("Senha", { exact: true }).fill("incorrect-password");
    await page.getByRole("button", { name: "Entrar no meu CRM" }).click();
    await expect(page.locator("form [role=alert]")).toContainText("Confira seu e-mail");
    await page.getByLabel("Senha", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Entrar no meu CRM" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { name: "Olá, Pessoa." })).toBeVisible();
    mkdirSync(".local/screenshots", { recursive: true });
    await page.screenshot({ path: ".local/screenshots/dashboard-desktop.png", fullPage: true });

    // A fresh browser context with the session cookie retains access.
    const sessionState = await page.context().storageState();
    const restored = await browser.newContext({ storageState: sessionState });
    const reopened = await restored.newPage();
    await reopened.goto("http://localhost:3100/configuracoes");
    await expect(reopened.getByLabel("Nome do negócio")).toHaveValue("Consultoria de Teste");
    await reopened.getByLabel("Nome do negócio").fill("Consultoria Atualizada");
    await reopened.getByRole("button", { name: "Salvar alterações" }).click();
    await expect(reopened.getByRole("status")).toHaveText("Dados do negócio salvos.");
    await reopened.reload();
    await expect(reopened.getByLabel("Nome do negócio")).toHaveValue("Consultoria Atualizada");
    expect((await sql.query('SELECT name FROM "Business"')).rows[0].name).toBe("Consultoria Atualizada");
    expect((await sql.query('SELECT COUNT(*)::int AS count FROM "AuditEvent" WHERE action = $1', ["business.updated"])).rows[0].count).toBe(1);
    await restored.close();

    for (const route of ["leads", "pipeline", "tarefas", "clientes", "vendas", "relatorios", "configuracoes"]) {
      await page.goto(`/${route}`);
      await expect(page.locator("main h1")).toBeVisible();
      expect(await page.locator("body").evaluate(el => el.scrollWidth <= window.innerWidth)).toBe(true);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dashboard");
    expect(await page.locator("body").evaluate(el => el.scrollWidth <= window.innerWidth)).toBe(true);
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await page.getByRole("link", { name: "Configurações", exact: true }).click();
    await expect(page).toHaveURL(/\/configuracoes$/);
    await expect(page.getByLabel("Nome do negócio")).toHaveValue("Consultoria Atualizada");
    expect(await page.locator("body").evaluate(el => el.scrollWidth <= window.innerWidth)).toBe(true);
    await page.screenshot({ path: ".local/screenshots/settings-mobile.png", fullPage: true, animations: "disabled" });
    await page.getByRole("button", { name: "Abrir menu" }).click();
    await page.getByRole("button", { name: "Sair da conta" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/configuracoes");
    await expect(page).toHaveURL(/\/login$/);

    // Database-backed rate limit also covers a sequence of fresh HTTP clients.
    let limited = false;
    for (let attempt = 0; attempt < 7; attempt++) {
      const response = await request.post("/api/auth/sign-in/email", { data: { email, password: "incorrect-password" }, headers: { Origin: "http://localhost:3100" } });
      if (response.status() === 429) { limited = true; break; }
    }
    expect(limited).toBe(true);
  } finally { await sql.end(); }
});
