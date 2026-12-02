import { randomBytes } from "node:crypto";
import { existsSync, writeFileSync, mkdirSync } from "node:fs";

if (existsSync(".env")) {
  console.log("O arquivo .env já existe e foi preservado.");
} else {
  const dbPassword = randomBytes(24).toString("hex");
  writeFileSync(".env", [
    `DATABASE_URL=postgresql://crm:${dbPassword}@127.0.0.1:55432/crm`,
    `BETTER_AUTH_SECRET=${randomBytes(48).toString("hex")}`,
    "BETTER_AUTH_URL=http://localhost:3000",
    "APP_URL=http://localhost:3000",
    `SETUP_TOKEN=${randomBytes(32).toString("hex")}`,
    `CRON_SECRET=${randomBytes(32).toString("hex")}`,
    "",
  ].join("\n"), { mode: 0o600, flag: "wx" });
  console.log("Ambiente local criado com segredos aleatórios. Nenhuma credencial foi exibida.");
}
mkdirSync(".local", { recursive: true });
