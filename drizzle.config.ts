import "dotenv/config";
import { defineConfig } from "drizzle-kit";
import base from "./drizzle.config.json";
const url =
  process.env.DIRECT_DATABASE_URL?.trim() || process.env.DATABASE_URL?.trim();
export default defineConfig({
  dialect: "postgresql",
  schema: base.schema,
  out: "./drizzle",
  schemaFilter: ["public"],
  tablesFilter: ["athar_*", "koora_*"],
  ...(url ? { dbCredentials: { url } } : {}),
});
