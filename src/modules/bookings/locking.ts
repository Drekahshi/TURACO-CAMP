import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/client";
import { env } from "@/lib/env";

const sessionQueues = new Map<string, Promise<unknown>>();

function enqueueInProcess<T>(key: string, work: () => Promise<T>): Promise<T> {
  const previous = sessionQueues.get(key) ?? Promise.resolve();
  const next = previous.catch(() => undefined).then(work);
  const tail = next.then(
    () => undefined,
    () => undefined
  );
  sessionQueues.set(key, tail);
  tail.finally(() => {
    if (sessionQueues.get(key) === tail) {
      sessionQueues.delete(key);
    }
  });
  return next;
}

function isRetryableSqliteLock(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes("P2034") || msg.includes("SQLITE_BUSY") || msg.includes("database is locked");
}

/**
 * Runs a booking mutation inside a serialized session-scoped transaction.
 * Uses `SELECT ... FOR UPDATE` on PostgreSQL and an in-process queue + lock retry on SQLite.
 */
export async function runWithSessionLock<T>(
  sessionId: string,
  fn: (tx: Prisma.TransactionClient) => Promise<T>
): Promise<T> {
  const isPostgres = env.DATABASE_URL.startsWith("postgres");

  if (isPostgres) {
    return prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "ExperienceSession" WHERE id = ${sessionId} FOR UPDATE`;
      return fn(tx);
    });
  }

  return enqueueInProcess(sessionId, async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await prisma.$transaction((tx) => fn(tx));
      } catch (err) {
        if (!isRetryableSqliteLock(err) || attempt === 4) throw err;
        await new Promise((r) => setTimeout(r, 25 * (attempt + 1)));
      }
    }
    throw new Error("Failed to acquire session lock.");
  });
}
