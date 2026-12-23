import { DatabaseSync, backup } from "node:sqlite";
import { mkdirSync, renameSync, readdirSync, unlinkSync } from "node:fs";
import { join, dirname } from "node:path";
const file = process.env.DB_PATH || "codnivo.sqlite";
const dir = join(dirname(file), "backups");
mkdirSync(dir, { recursive: true, mode: 0o700 });
const name = join(
  dir,
  "codnivo-" + new Date().toISOString().slice(0, 10) + ".sqlite",
);
const source = new DatabaseSync(file, { readOnly: true });
try {
  await backup(source, name + ".tmp");
} finally {
  source.close();
}
const snapshot = new DatabaseSync(name + ".tmp", { readOnly: true });
try {
  if (snapshot.prepare("PRAGMA quick_check").get().quick_check !== "ok")
    throw Error("Backup check failed");
} finally {
  snapshot.close();
}
renameSync(name + ".tmp", name);
for (const old of readdirSync(dir)
  .filter((n) => /^codnivo-\d{4}-\d\d-\d\d\.sqlite$/.test(n))
  .sort()
  .slice(0, -7))
  unlinkSync(join(dir, old));
