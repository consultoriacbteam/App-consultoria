import "dotenv/config";
import { randomBytes } from "node:crypto";
import { spawnSync, spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { Client } from "pg";

const source = new URL(process.env.DATABASE_URL ?? "");
if (source.hostname !== "127.0.0.1" || source.port !== "55432") throw new Error("E2E permitido somente no PostgreSQL de desenvolvimento local.");
source.pathname = "/postgres";
const admin = new Client({ connectionString: source.toString() });
await admin.connect();
// Fixed, isolated database; never use the operational DB for test cleanup.
await admin.query('DROP DATABASE IF EXISTS "crm_e2e" WITH (FORCE)');
await admin.query('CREATE DATABASE "crm_e2e"');
await admin.end();
source.pathname = "/crm_e2e";
const token = randomBytes(32).toString("hex");
const env = {
  ...process.env,
  DATABASE_URL: source.toString(),
  BETTER_AUTH_SECRET: randomBytes(48).toString("hex"),
  SETUP_TOKEN: token,
  APP_URL: "http://localhost:3100",
  BETTER_AUTH_URL: "http://localhost:3100",
};
mkdirSync(".local", { recursive: true });
writeFileSync(".local/e2e.json", JSON.stringify({ token, databaseUrl: source.toString() }), { mode: 0o600 });
const migrated = spawnSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], { env, stdio: "inherit" });
if (migrated.status !== 0) process.exit(1);
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3100"], { env, stdio: "inherit" });
server.on("exit", code => process.exit(code ?? 0));
process.on("SIGTERM", () => server.kill());
process.on("SIGINT", () => server.kill());
