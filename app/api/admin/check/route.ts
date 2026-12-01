import { NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/admin-session";

export async function GET(request: Request) {
  const isAdmin = await isAdminRequest(request);
  return NextResponse.json(
    { isAdmin },
    { headers: { "Cache-Control": "no-store" } },
  );
}
