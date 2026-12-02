import "dotenv/config";
import { writeFileSync, mkdirSync } from "node:fs";

if (!process.env.SETUP_TOKEN || process.env.SETUP_TOKEN.length < 32) throw new Error("Execute npm run local:prepare ou configure SETUP_TOKEN.");
const url = new URL("/setup", process.env.APP_URL ?? "http://localhost:3000");
url.searchParams.set("token", process.env.SETUP_TOKEN);
mkdirSync(".local", { recursive: true });
writeFileSync(".local/Primeiro acesso.url", `[InternetShortcut]\r\nURL=${url.toString()}\r\n`, { mode: 0o600 });
console.log("Abra o arquivo .local/Primeiro acesso.url para criar sua conta. O link é desativado após o primeiro cadastro.");
