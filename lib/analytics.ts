import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type CountRow = { value: number | bigint | string };

export async function ensureAnalyticsTable() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "VisitorEvent" (
      "id" BIGSERIAL PRIMARY KEY,
      "visitorId" TEXT NOT NULL,
      "path" TEXT NOT NULL,
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "VisitorEvent_createdAt_idx"
    ON "VisitorEvent" ("createdAt")
  `);
  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS "VisitorEvent_visitorId_createdAt_idx"
    ON "VisitorEvent" ("visitorId", "createdAt")
  `);
}

async function getCount(sql: Prisma.Sql): Promise<number> {
  const rows = await prisma.$queryRaw<CountRow[]>(sql);
  return Number(rows[0]?.value ?? 0);
}

export async function recordPageView(visitorId: string, path: string) {
  await ensureAnalyticsTable();
  await prisma.$executeRaw`
    INSERT INTO "VisitorEvent" ("visitorId", "path", "createdAt")
    VALUES (${visitorId}, ${path}, NOW())
  `;
}

export async function getAnalyticsSummary() {
  await ensureAnalyticsTable();
  const day = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const month = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const onlineSince = new Date(Date.now() - 5 * 60 * 1000);

  const [viewsDay, visitorsDay, visitorsMonth, online, topPages] = await Promise.all([
    getCount(prisma.$queryRaw`SELECT COUNT(*)::bigint AS value FROM "VisitorEvent" WHERE "createdAt" >= ${day}`),
    getCount(prisma.$queryRaw`SELECT COUNT(DISTINCT "visitorId")::bigint AS value FROM "VisitorEvent" WHERE "createdAt" >= ${day}`),
    getCount(prisma.$queryRaw`SELECT COUNT(DISTINCT "visitorId")::bigint AS value FROM "VisitorEvent" WHERE "createdAt" >= ${month}`),
    getCount(prisma.$queryRaw`SELECT COUNT(DISTINCT "visitorId")::bigint AS value FROM "VisitorEvent" WHERE "createdAt" >= ${onlineSince}`),
    prisma.$queryRaw<Array<{ path: string; views: bigint }>>`
      SELECT "path", COUNT(*)::bigint AS views
      FROM "VisitorEvent"
      WHERE "createdAt" >= ${month}
      GROUP BY "path"
      ORDER BY COUNT(*) DESC
      LIMIT 5
    `,
  ]);

  return {
    viewsDay,
    visitorsDay,
    visitorsMonth,
    online,
    topPages: topPages.map((item) => ({ path: item.path, views: Number(item.views) })),
  };
}
