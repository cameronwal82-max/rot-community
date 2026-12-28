import { readdir, readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";

const BOOLEAN_COLUMNS = new Set([
  "active",
  "baseline",
  "cinema_savant",
  "has_password",
  "has_ticket",
  "sold_out",
  "ticket_guest",
  "grandfathered",
  "couples_pass",
  "solved",
  "revealed",
  "awarded",
]);

export type SqliteDb = {
  query: <T>(text: string, params?: unknown[]) => T[];
};

export async function openSqlite(path: string): Promise<SqliteDb> {
  const db = new DatabaseSync(path);
  db.exec("pragma foreign_keys = on");
  db.exec("create table if not exists schema_migrations (name text primary key)");
  const done = new Set(
    (db.prepare("select name from schema_migrations").all() as { name: string }[]).map((row) => row.name),
  );
  const files = (await readdir("migrations").catch(() => [])).filter((file) => file.endsWith(".sql")).sort();
  for (const file of files.filter((name) => !done.has(name))) {
    const migration = toSqliteSql(await readFile(`migrations/${file}`, "utf8"));
    db.exec("begin");
    try {
      for (const statement of splitSql(migration).map(sqliteUpsert)) {
        try {
          db.exec(statement);
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (!/duplicate column name/i.test(message)) throw error;
        }
      }
      db.prepare("insert into schema_migrations (name) values (?)").run(file);
      db.exec("commit");
    } catch (error) {
      db.exec("rollback");
      throw error;
    }
  }
  return {
    query<T>(text: string, params: unknown[] = []) {
      const prepared = prepareQuery(text, params);
      const statement = db.prepare(prepared.sql);
      const rows = statement.all(...(prepared.values as never[])) as Record<string, unknown>[];
      return rows.map((row) => coerceBooleans(row)) as T[];
    },
  };
}

export function toSqliteSql(sql: string): string {
  return sql
    .replace(/\btimestamptz\b/gi, "text")
    .replace(/\bboolean\b/gi, "integer")
    .replace(/\bdate\b/gi, "text")
    .replace(/add column if not exists/gi, "add column")
    .replace(/default now\(\)/gi, "default (datetime('now'))")
    .replace(/\btrue\b/gi, "1")
    .replace(/\bfalse\b/gi, "0")
    .replace(
      /cast\(extract\(year from \(created_at at time zone 'America\/Chicago'\)\) as integer\)/gi,
      "cast(substr(created_at, 1, 4) as integer)",
    );
}

function sqliteUpsert(statement: string): string {
  if (/^\s*insert\s+/i.test(statement) && /\bselect\b/i.test(statement) && /\bon conflict\b/i.test(statement)) {
    const beforeConflict = statement.split(/\bon conflict\b/i)[0] ?? "";
    if (!/\bwhere\b/i.test(beforeConflict)) return statement.replace(/\bon conflict\b/i, "where true on conflict");
  }
  return statement;
}

function splitSql(sql: string): string[] {
  return sql
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);
}

function prepareQuery(text: string, params: unknown[]): { sql: string; values: unknown[] } {
  let sql = text
    .replace(/now\(\)\s*-\s*interval\s*'15 minutes'/gi, "datetime('now', '-15 minutes')")
    .replace(/now\(\)/gi, "datetime('now')")
    .replace(/::timestamptz\b/gi, "")
    .replace(/::text\b/g, "")
    .replace(/=\s*any\(\$(\d+)::(?:text|date)\[\]\)/gi, "in (select value from json_each($$$1))");
  if (/^\s*insert\s+/i.test(sql) && /\bselect\b/i.test(sql) && /\bon conflict\b/i.test(sql)) {
    const beforeConflict = sql.split(/\bon conflict\b/i)[0] ?? "";
    if (!/\bwhere\b/i.test(beforeConflict)) sql = sql.replace(/\bon conflict\b/i, "where true on conflict");
  }
  const values: unknown[] = [];
  sql = sql.replace(/\$(\d+)/g, (_match, index: string) => {
    values.push(sqliteValue(params[Number(index) - 1]));
    return "?";
  });
  return { sql, values };
}

function sqliteValue(value: unknown): unknown {
  if (typeof value === "boolean") return value ? 1 : 0;
  if (Array.isArray(value)) return JSON.stringify(value);
  if (value === undefined) return null;
  return value;
}

function coerceBooleans(row: Record<string, unknown>): Record<string, unknown> {
  const next: Record<string, unknown> = { ...row };
  for (const [key, value] of Object.entries(next)) {
    if (!BOOLEAN_COLUMNS.has(key) || value == null) continue;
    if (value === 0 || value === 1 || value === "0" || value === "1") next[key] = Number(value) === 1;
  }
  return next;
}
