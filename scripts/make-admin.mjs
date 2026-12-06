import "dotenv/config";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
const email = process.argv[2]?.trim().toLowerCase();
if (!process.env.DATABASE_URL || !email)
  throw new Error(
    "Usage: node scripts/make-admin.mjs existing-user@example.com",
  );
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  const result = await drizzle(pool).execute(
    sql`update koora_users set role='admin' where email=${email} returning id`,
  );
  if (!result.rowCount)
    throw new Error("No registered account found. Register in the app first.");
  console.log(
    "Administrator role granted. Reopen the account panel after refreshing.",
  );
} finally {
  await pool.end();
}
