import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";
import { recordAnalyticsEvent } from "@/lib/analytics";

const COOKIE="elayen_visitor";
const allowed = new Set(["page_view","add_to_cart","checkout_start","purchase"]);

export async function POST(request:Request) {
  try {
    const body=await request.json();
    const eventType=typeof body.eventType==="string" ? body.eventType : "page_view";
    const path=typeof body.path==="string" ? body.path : "/";
    if (!allowed.has(eventType) || !path.startsWith("/") || path.startsWith("//") || path.length>300 || path.startsWith("/admin") || path.startsWith("/api")) {
      return NextResponse.json({ok:false},{status:400});
    }
    const cookieStore=await cookies();
    let visitorId=cookieStore.get(COOKIE)?.value;
    if (!visitorId || !/^[0-9a-f-]{36}$/i.test(visitorId)) visitorId=randomUUID();
    const referrer=typeof body.referrer==="string" ? body.referrer : "";
    let source="Direct";
    try {
      const host=new URL(referrer).hostname.toLowerCase();
      if (host && !host.includes("elayen.eu")) {
        source=host.includes("google") ? "Google" : host.includes("facebook") || host.includes("instagram") ? "Meta" : host.includes("tiktok") ? "TikTok" : host.replace(/^www\./,"").slice(0,40);
      }
    } catch {}
    const ua=typeof body.userAgent==="string" ? body.userAgent : "";
    const device=/ipad|tablet/i.test(ua) ? "Таблет" : /mobile|android|iphone/i.test(ua) ? "Мобилен" : ua ? "Компютър" : "Друго";
    const productId=Number.isSafeInteger(body.productId) && body.productId>0 ? body.productId : null;
    await recordAnalyticsEvent({visitorId,path,eventType,productId,source,device});
    const response=NextResponse.json({ok:true});
    if (!cookieStore.get(COOKIE)?.value) response.cookies.set(COOKIE,visitorId,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:31536000});
    return response;
  } catch {
    return NextResponse.json({ok:false},{status:503});
  }
}
