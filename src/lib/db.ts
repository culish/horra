import mysql, { type Pool, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";

/**
 * MySQL connection for the staff area (users, payments, inquiries, notes, uploaded files).
 *
 * Configure with DATABASE_URL (mysql://user:pass@host:3306/name) or DB_HOST / DB_PORT / DB_USER /
 * DB_PASSWORD / DB_NAME. Without them the public site works exactly as before and /admin explains
 * what to set. Tables are created on first use (see SCHEMA), so there is no migration step.
 */

const env = (k: string) => process.env[k]?.trim() || undefined;

export function dbConfigured() {
  return Boolean(env("DATABASE_URL") || (env("DB_HOST") && env("DB_USER") && env("DB_NAME")));
}

const globalForDb = globalThis as unknown as { horraPool?: Pool; horraSchema?: Promise<void> };

function pool(): Pool {
  if (globalForDb.horraPool) return globalForDb.horraPool;
  const common = {
    connectionLimit: 5,
    waitForConnections: true,
    timezone: "Z",
    dateStrings: false,
    charset: "utf8mb4",
  } as const;
  const url = env("DATABASE_URL");
  globalForDb.horraPool = url
    ? mysql.createPool({ uri: url, ...common })
    : mysql.createPool({
        host: env("DB_HOST"),
        port: Number(env("DB_PORT") ?? 3306),
        user: env("DB_USER"),
        password: env("DB_PASSWORD") ?? "",
        database: env("DB_NAME"),
        ...common,
      });
  // Store and compare every DATETIME in UTC, whatever the server's own time zone is.
  globalForDb.horraPool.pool.on("connection", (conn) => conn.query("SET time_zone = '+00:00'"));
  return globalForDb.horraPool;
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(190) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    role VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at DATETIME NULL
  ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash CHAR(64) PRIMARY KEY,
    user_id INT UNSIGNED NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX (user_id)
  ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS orders (
    order_id VARCHAR(64) PRIMARY KEY,
    kind VARCHAR(20) NOT NULL,
    status VARCHAR(30) NOT NULL,
    paid TINYINT(1) NOT NULL DEFAULT 0,
    amount BIGINT NOT NULL DEFAULT 0,
    customer_name VARCHAR(190) NULL,
    customer_email VARCHAR(190) NULL,
    customer_phone VARCHAR(60) NULL,
    description VARCHAR(255) NULL,
    reference VARCHAR(120) NULL,
    payment_type VARCHAR(60) NULL,
    details JSON NULL,
    created_by INT UNSIGNED NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    paid_at DATETIME NULL,
    INDEX (created_at), INDEX (status)
  ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS inquiries (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    variant VARCHAR(40) NOT NULL,
    context VARCHAR(80) NULL,
    language VARCHAR(8) NULL,
    name VARCHAR(190) NULL,
    email VARCHAR(190) NULL,
    phone VARCHAR(60) NULL,
    fields JSON NOT NULL,
    page VARCHAR(200) NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'new',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX (created_at)
  ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS notes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    entity VARCHAR(20) NOT NULL,
    entity_id VARCHAR(64) NOT NULL,
    user_id INT UNSIGNED NULL,
    body TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX (entity, entity_id)
  ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS visa_prices_usd (
    id VARCHAR(40) PRIMARY KEY,
    standard BIGINT NOT NULL,
    express BIGINT NULL,
    updated_by INT UNSIGNED NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) DEFAULT CHARSET=utf8mb4`,
  // Uploaded documents live in the database: private by default and they survive redeploys.
  `CREATE TABLE IF NOT EXISTS settings (
    k VARCHAR(60) PRIMARY KEY,
    v VARCHAR(255) NOT NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) DEFAULT CHARSET=utf8mb4`,
  `CREATE TABLE IF NOT EXISTS files (
    id CHAR(32) PRIMARY KEY,
    entity VARCHAR(20) NULL,
    entity_id VARCHAR(64) NULL,
    label VARCHAR(40) NULL,
    name VARCHAR(190) NOT NULL,
    mime VARCHAR(60) NOT NULL,
    size INT UNSIGNED NOT NULL,
    data MEDIUMBLOB NOT NULL,
    created_by INT UNSIGNED NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX (entity, entity_id), INDEX (created_at)
  ) DEFAULT CHARSET=utf8mb4`,
];

function ensureSchema() {
  globalForDb.horraSchema ??= (async () => {
    for (const sql of SCHEMA) await pool().query(sql);
  })().catch((e) => {
    globalForDb.horraSchema = undefined;
    throw e;
  });
  return globalForDb.horraSchema;
}

/** null when the database answers; otherwise "missing" (not configured) or the driver's error code. */
export async function dbProblem(): Promise<string | null> {
  if (!dbConfigured()) return "missing";
  try {
    await ensureSchema();
    return null;
  } catch (e) {
    const err = e as { code?: string; message?: string };
    console.error("[db] connection failed:", err.code, err.message);
    return err.code ?? "unknown";
  }
}

export type Row = RowDataPacket;

export async function query<T = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  if (!dbConfigured()) throw new Error("Database is not configured");
  await ensureSchema();
  const [rows] = await pool().query<RowDataPacket[]>(sql, params);
  return rows as T[];
}

export async function execute(sql: string, params: unknown[] = []): Promise<ResultSetHeader> {
  if (!dbConfigured()) throw new Error("Database is not configured");
  await ensureSchema();
  const [res] = await pool().query<ResultSetHeader>(sql, params);
  return res;
}
