import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { attachDatabasePool } from "@vercel/functions";

// No connection is opened during a build, or in the unconfigured public catalog.
const connectionString = process.env.DATABASE_URL?.trim();
export const databaseConfigured = Boolean(connectionString);
const onVercel = process.env.VERCEL === "1";
const cache = globalThis as typeof globalThis & { __atharPool?: Pool };

function createPool() {
  const p = new Pool({
    connectionString,
    max: onVercel ? 3 : 5,
    idleTimeoutMillis: onVercel ? 5000 : 20000,
    connectionTimeoutMillis: 7000,
    application_name: "athar",
  });
  // Idle-connection errors should not kill a warm worker. Never log connection URLs.
  p.on("error", () =>
    console.error("An idle PostgreSQL connection was closed."),
  );
  if (onVercel && databaseConfigured) attachDatabasePool(p);
  return p;
}
export const pool = (cache.__atharPool ??= createPool());
export const db = drizzle(pool);
