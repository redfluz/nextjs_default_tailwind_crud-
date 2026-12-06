import "dotenv/config";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { database } from "../app/lib/server/db.js";

const db = database();
try {
  await db.execute("CREATE TABLE IF NOT EXISTS schema_migrations (version VARCHAR(255) NOT NULL PRIMARY KEY, applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  const folder = path.join(process.cwd(), "migrations");
  const names = (await readdir(folder)).filter(name => name.endsWith(".up.sql")).sort();
  for (const name of names) {
    const version = name.replace(/\.up\.sql$/, "");
    const [found] = await db.execute("SELECT version FROM schema_migrations WHERE version=?", [version]);
    if (found.length) continue;
    const sql = await readFile(path.join(folder, name), "utf8");
    for (const statement of sql.split(";").map(x => x.trim()).filter(Boolean)) await db.query(statement);
    await db.execute("INSERT INTO schema_migrations(version) VALUES(?)", [version]);
    console.log("Applied", version);
  }
} finally { await db.end(); }
