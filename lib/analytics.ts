import { prisma } from "@/lib/prisma";

type CountRow = { value: number | bigint | string };

export async function ensureAnalyticsTable() {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "VisitorEvent" (
      "id" BIGSERIAL PRIMARY KEY,
      "visitorId" TEXT NOT NULL,
      "path" TEXT NOT NULL,
      "eventType" TEXT NOT NULL DEFAULT 'page_view',
      "productId" INTEGER,
      "source" TEXT NOT NULL DEFAULT 'Direct',
      "device" TEXT NOT NULL DEFAULT 'Друго',
      "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await prisma.$executeRawUnsafe(`ALTER TABLE "VisitorEvent" ADD COLUMN IF NOT EXISTS "eventType" TEXT NOT NULL DEFAULT 'page_view'`);
  await prisma.$executeRawUnsafe(`ALTER TABLE "VisitorEvent" ADD COLUMN IF NOT EXISTS "productId" INTEGER`);
  await prisma.$executeRawUnsafe(`ALTER TABLE "VisitorEvent" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'Direct'`);
  await prisma.$executeRawUnsafe(`ALTER TABLE "VisitorEvent" ADD COLUMN IF NOT EXISTS "device" TEXT NOT NULL DEFAULT 'Друго'`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "VisitorEvent_createdAt_idx" ON "VisitorEvent" ("createdAt")`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "VisitorEvent_visitorId_createdAt_idx" ON "VisitorEvent" ("visitorId", "createdAt")`);
  await prisma.$executeRawUnsafe(`CREATE INDEX IF NOT EXISTS "VisitorEvent_eventType_createdAt_idx" ON "VisitorEvent" ("eventType", "createdAt")`);
}

export async function recordAnalyticsEvent(input: {
  visitorId: string; path: string; eventType: string; productId?: number | null;
  source?: string; device?: string;
}) {
  await ensureAnalyticsTable();
  await prisma.$executeRaw`
    INSERT INTO "VisitorEvent" ("visitorId","path","eventType","productId","source","device","createdAt")
    VALUES (${input.visitorId},${input.path},${input.eventType},${input.productId ?? null},${input.source ?? "Direct"},${input.device ?? "Друго"},NOW())
  `;
}

async function count(query: Promise<CountRow[]>) {
  const rows = await query;
  return Number(rows[0]?.value ?? 0);
}

export async function getAnalyticsSummary() {
  await ensureAnalyticsTable();
  const now = new Date();
  const day = new Date(now.getTime() - 86400000);
  const month = new Date(now.getTime() - 30 * 86400000);
  const onlineSince = new Date(now.getTime() - 300000);
  const [viewsDay, visitorsDay, visitorsMonth, online, topPages, hourly, daily, sources, devices, topProducts, addToCart, checkoutStarts, purchases] = await Promise.all([
    count(prisma.$queryRaw<CountRow[]>`SELECT COUNT(*)::bigint AS value FROM "VisitorEvent" WHERE "eventType"='page_view' AND "createdAt">=${day}`),
    count(prisma.$queryRaw<CountRow[]>`SELECT COUNT(DISTINCT "visitorId")::bigint AS value FROM "VisitorEvent" WHERE "createdAt">=${day}`),
    count(prisma.$queryRaw<CountRow[]>`SELECT COUNT(DISTINCT "visitorId")::bigint AS value FROM "VisitorEvent" WHERE "createdAt">=${month}`),
    count(prisma.$queryRaw<CountRow[]>`SELECT COUNT(DISTINCT "visitorId")::bigint AS value FROM "VisitorEvent" WHERE "createdAt">=${onlineSince}`),
    prisma.$queryRaw<Array<{path:string;views:bigint}>>`SELECT "path",COUNT(*)::bigint AS views FROM "VisitorEvent" WHERE "eventType"='page_view' AND "createdAt">=${month} GROUP BY "path" ORDER BY COUNT(*) DESC LIMIT 5`,
    prisma.$queryRaw<Array<{bucket:Date;views:bigint}>>`SELECT date_trunc('hour',"createdAt") AS bucket,COUNT(*)::bigint AS views FROM "VisitorEvent" WHERE "eventType"='page_view' AND "createdAt">=${day} GROUP BY 1 ORDER BY 1`,
    prisma.$queryRaw<Array<{bucket:Date;views:bigint}>>`SELECT date_trunc('day',"createdAt") AS bucket,COUNT(*)::bigint AS views FROM "VisitorEvent" WHERE "eventType"='page_view' AND "createdAt">=${month} GROUP BY 1 ORDER BY 1`,
    prisma.$queryRaw<Array<{label:string;value:bigint}>>`SELECT "source" AS label,COUNT(*)::bigint AS value FROM "VisitorEvent" WHERE "eventType"='page_view' AND "createdAt">=${month} GROUP BY "source" ORDER BY COUNT(*) DESC LIMIT 6`,
    prisma.$queryRaw<Array<{label:string;value:bigint}>>`SELECT "device" AS label,COUNT(*)::bigint AS value FROM "VisitorEvent" WHERE "eventType"='page_view' AND "createdAt">=${month} GROUP BY "device" ORDER BY COUNT(*) DESC`,
    prisma.$queryRaw<Array<{productId:number;views:bigint}>>`SELECT "productId",COUNT(*)::bigint AS views FROM "VisitorEvent" WHERE "eventType"='page_view' AND "productId" IS NOT NULL AND "createdAt">=${month} GROUP BY "productId" ORDER BY COUNT(*) DESC LIMIT 6`,
    count(prisma.$queryRaw<CountRow[]>`SELECT COUNT(*)::bigint AS value FROM "VisitorEvent" WHERE "eventType"='add_to_cart' AND "createdAt">=${month}`),
    count(prisma.$queryRaw<CountRow[]>`SELECT COUNT(*)::bigint AS value FROM "VisitorEvent" WHERE "eventType"='checkout_start' AND "createdAt">=${month}`),
    count(prisma.$queryRaw<CountRow[]>`SELECT COUNT(*)::bigint AS value FROM "VisitorEvent" WHERE "eventType"='purchase' AND "createdAt">=${month}`),
  ]);
  const pageProductIds = topPages.map(p => { const parts = p.path.split("/"); return parts[1] === "products" && /^\d+$/.test(parts[2] ?? "") ? Number(parts[2]) : null; }).filter((id): id is number => id !== null);
  const productIds = [...new Set([...topProducts.map(p => p.productId), ...pageProductIds])];
  const products = productIds.length ? await prisma.product.findMany({where:{id:{in:productIds}},select:{id:true,name:true,image:true}}) : [];
  const productMap = new Map(products.map(p=>[p.id,p]));
  return {
    viewsDay, visitorsDay, visitorsMonth, online,
    topPages: topPages.map(x=>{ const parts=x.path.split("/"); const productId=parts[1] === "products" && /^\d+$/.test(parts[2] ?? "") ? Number(parts[2]) : null; const product=productId !== null ? productMap.get(productId) : undefined; return {path:x.path,views:Number(x.views),productId,name:product?.name ?? null,image:product?.image ?? null}; }),
    hourly: hourly.map(x=>({label:x.bucket.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit",hour12:false}),value:Number(x.views)})),
    daily: daily.map(x=>({label:x.bucket.toLocaleDateString("bg-BG",{day:"2-digit",month:"2-digit"}),value:Number(x.views)})),
    sources: sources.map(x=>({label:x.label,value:Number(x.value)})),
    devices: devices.map(x=>({label:x.label,value:Number(x.value)})),
    topProducts: topProducts.map(x=>({id:x.productId,name:productMap.get(x.productId)?.name ?? `Продукт #${x.productId}`,image:productMap.get(x.productId)?.image ?? "",views:Number(x.views)})),
    addToCart, checkoutStarts, purchases,
    conversion: visitorsMonth ? Number((purchases / visitorsMonth * 100).toFixed(1)) : 0,
  };
}
