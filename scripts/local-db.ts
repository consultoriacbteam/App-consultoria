import "dotenv/config";
import EmbeddedPostgres from "embedded-postgres";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";

const url = new URL(process.env.DATABASE_URL ?? "");
if (url.hostname !== "127.0.0.1" || url.pathname !== "/crm" || url.port !== "55432") {
  throw new Error("Este comando é exclusivo do PostgreSQL local em 127.0.0.1:55432/crm.");
}
const databaseDir = path.resolve(".local/postgres");
mkdirSync(".local", { recursive: true });
const pg = new EmbeddedPostgres({
  databaseDir,
  user: decodeURIComponent(url.username), password: decodeURIComponent(url.password),
  port: Number(url.port), persistent: true, authMethod: "scram-sha-256",
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  postgresFlags: ["-h", "127.0.0.1"],
  onLog: () => {},
  onError: (message: unknown) => {
    // PostgreSQL also writes ordinary startup messages to stderr.
    const value = String(message);
    if (/FATAL|PANIC/i.test(value)) console.error(value);
  },
});
if (!existsSync(path.join(databaseDir, "PG_VERSION"))) await pg.initialise();
await pg.start();
const client = pg.getPgClient();
await client.connect();
try {
  const result = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", ["crm"]);
  if (!result.rowCount) await client.query('CREATE DATABASE "crm"');
} finally { await client.end(); }
console.log("PostgreSQL local pronto em 127.0.0.1:55432. Dados persistidos em .local/postgres.");
let stopping = false;
const stop = async () => {
  if (stopping) return;
  stopping = true;
  await pg.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 60_000);
