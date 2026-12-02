import "dotenv/config";
import { mkdirSync, cpSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import path from "node:path";
const url = new URL(process.env.DATABASE_URL || "");
if (url.hostname !== "127.0.0.1" || url.pathname !== "/crm" || url.port !== "55432") throw new Error("Exclusivo do banco operacional local.");
const label = process.argv[2] || "phase4";
if (!/^phase[0-9]+$/.test(label)) throw new Error("Rótulo de backup inválido.");
const source = path.resolve(".local/postgres");
const target = path.resolve(".local/backups", `${label}-${new Date().toISOString().replace(/[:.]/g, "-")}`);
const ctl = path.resolve("node_modules/@embedded-postgres/windows-x64/native/bin/pg_ctl.exe");
const run = (args: string[]) => { const r = spawnSync(ctl, args, { encoding: "utf8", stdio: args[0] === "start" ? "ignore" : "pipe" }); if (r.status !== 0) throw new Error(r.stderr || r.error?.message || "pg_ctl falhou"); };
mkdirSync(path.dirname(target), { recursive: true });
run(["stop", "-D", source, "-m", "fast", "-w"]);
try {
  cpSync(source, target, { recursive: true, errorOnExist: true, force: false });
  let verified = 0;
  function check(dir: string) { for (const entry of readdirSync(path.join(source, dir), { withFileTypes: true })) { const rel = path.join(dir, entry.name); if (entry.isDirectory()) check(rel); else { const hash = (root: string) => createHash("sha256").update(readFileSync(path.join(root, rel))).digest("hex"); if (hash(source) !== hash(target)) throw new Error("Cópia divergente: " + rel); verified++; } } }
  check("");
  writeFileSync(path.resolve(`.local/backups/${label}-backup.json`), JSON.stringify({ target, verifiedFiles: verified, method: "cold-copy-sha256", verifiedAt: new Date().toISOString() }));
  console.log("Backup físico com PostgreSQL parado; hashes conferidos:", target, verified, "arquivos.");
} finally { run(["start", "-D", source, "-o", "-p 55432 -h 127.0.0.1", "-l", path.resolve(".local/postgres-backup-restart.log"), "-w"]); }
