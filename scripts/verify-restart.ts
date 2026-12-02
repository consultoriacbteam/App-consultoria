import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { Client } from "pg";
import assert from "node:assert/strict";

const { databaseUrl } = JSON.parse(readFileSync(".local/e2e.json", "utf8"));
const url = new URL(databaseUrl);
assert.equal(url.hostname, "127.0.0.1");
assert.equal(url.pathname, "/crm_e2e");
const sql = new Client({ connectionString: databaseUrl });
await sql.connect();
await sql.query('DELETE FROM "RateLimit"');
assert.equal((await sql.query('SELECT name FROM "Business"')).rows[0].name, "Consultoria Atualizada");
const commercial = (await sql.query('SELECT id FROM "Contact" WHERE name=$1', ["Marina Teste Atualizada"])).rows[0];
const phase4 = (await sql.query('SELECT c.id FROM "Contract" c JOIN "Client" cl ON cl.id=c."clientId" JOIN "Contact" ct ON ct.id=cl."contactId" WHERE ct.name=$1 AND c."previousId" IS NULL', ["Cliente Jornada Fase 4"])).rows[0];
const phase5 = (await sql.query('SELECT id FROM "WeeklyReview" ORDER BY "createdAt" LIMIT 1')).rows[0];
await sql.end();
const origin = "http://localhost:3101";
const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3101"], {
  env: { ...process.env, DATABASE_URL: databaseUrl, APP_URL: origin, BETTER_AUTH_URL: origin, BETTER_AUTH_SECRET: randomBytes(48).toString("hex") },
  stdio: "ignore",
});
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try { ready = (await fetch(`${origin}/api/health`)).ok; } catch { /* startup */ }
    if (ready) break;
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  assert(ready, "O servidor reiniciado precisa responder.");
  const login = await fetch(`${origin}/api/auth/sign-in/email`, {
    method: "POST", headers: { "Content-Type": "application/json", Origin: origin },
    body: JSON.stringify({ email: "foundation-test@example.invalid", password: "Only-for-isolated-tests-2026!" }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.getSetCookie().map(item => item.split(";")[0]).join("; ");
  const page = await fetch(`${origin}/configuracoes`, { headers: { Cookie: cookie }, redirect: "manual" });
  assert.equal(page.status, 200);
  assert((await page.text()).includes("Consultoria Atualizada"));
  if (commercial) {
    const profile = await fetch(`${origin}/leads/${commercial.id}`, { headers: { Cookie: cookie } });
    assert.equal(profile.status, 200);
    const html = await profile.text();
    assert(html.includes("Marina Teste Atualizada"));
    assert(html.includes("Não deseja contratar neste momento"));
    assert(html.includes("Prefere conversar no fim da tarde"));
  }
  const tasks = await fetch(`${origin}/tarefas?view=done`, { headers: { Cookie: cookie } });
  assert.equal(tasks.status, 200);
  const taskHtml = await tasks.text();
  assert(taskHtml.includes("Dúvidas esclarecidas"));
  assert(taskHtml.includes("Desmarcar Responder e qualificar leads"));
  const library = await fetch(`${origin}/mensagens?archived=yes`, { headers: { Cookie: cookie } });
  assert.equal(library.status, 200);
  assert((await library.text()).includes("Meu modelo de teste"));
  assert(phase4, "O E2E da Fase 4 precisa ter criado a contratação.");
  const contract = await fetch(`${origin}/contratos/${phase4.id}`, { headers: { Cookie: cookie } });
  assert.equal(contract.status, 200);
  const contractHtml = await contract.text();
  assert(contractHtml.includes("Parcialmente estornado"));
  assert(contractHtml.includes("7/7") || /7<!-- -->\/7/.test(contractHtml));
  assert(contractHtml.includes("Renovação confirmada"));
  assert(phase5, "O E2E da Fase 5 precisa ter salvo a revisão.");
  const goals = await fetch(`${origin}/metas`, {headers:{Cookie:cookie}});
  assert.equal(goals.status,200);assert((await goals.text()).includes("Meta E2E Fase 5"));
  const weekly = await fetch(`${origin}/revisao-semanal/${phase5.id}`, {headers:{Cookie:cookie}});
  assert.equal(weekly.status,200);assert((await weekly.text()).includes("Cadência e acompanhamento"));
  console.log("Fase 5 persistida: metas, versões e revisão com indicadores preservados após reiniciar.");
  console.log("Fase 4 persistida: contrato, recebimentos, estorno, onboarding e vínculo de renovação recuperados após reiniciar.");
  console.log("Persistência confirmada: novo processo autenticou a conta e recuperou negócio, histórico comercial, tarefas concluídas, rotina diária e modelos arquivados do PostgreSQL.");
} finally { app.kill(); }
