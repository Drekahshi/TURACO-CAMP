import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

function readDatabaseUrlFromDotEnv() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return undefined;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const match = /^DATABASE_URL\s*=\s*(.+)$/.exec(trimmed);
    if (match?.[1]) {
      return match[1].trim().replace(/^["']|["']$/g, "");
    }
  }
  return undefined;
}

const databaseUrl = process.env.DATABASE_URL ?? readDatabaseUrlFromDotEnv();
const isPostgres = Boolean(databaseUrl && /^postgres(ql)?:\/\//i.test(databaseUrl));
const schemaPath = isPostgres ? "prisma/schema.postgres.prisma" : "prisma/schema.prisma";

const env = { ...process.env };
if (!env.DATABASE_URL && !isPostgres) {
  // Allow `prisma generate` to succeed in clean CI environments before DATABASE_URL is injected.
  env.DATABASE_URL = databaseUrl ?? "file:./dev.db";
}

console.log(`Generating Prisma Client using ${schemaPath}...`);
execSync(`npx prisma generate --schema=${schemaPath}`, {
  stdio: "inherit",
  env,
});
