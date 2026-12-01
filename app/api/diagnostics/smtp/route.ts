import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const host = process.env.SMTP_HOST || "mail.elayen.eu";
  const user = process.env.SMTP_USER || process.env.EMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS;

  if (!user || !pass) {
    return NextResponse.json({ error: "SMTP credentials are not configured" }, { status: 503 });
  }

  const results: Record<string, { ok: boolean; code?: string }> = {};

  for (const port of [465, 587]) {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
    });

    try {
      await transporter.verify();
      results[String(port)] = { ok: true };
    } catch (error) {
      const code = error && typeof error === "object" && "code" in error
        ? String((error as { code?: unknown }).code || "UNKNOWN")
        : "UNKNOWN";
      results[String(port)] = { ok: false, code };
    } finally {
      transporter.close();
    }
  }

  return NextResponse.json({ hostReachability: results, checkedPorts: [465, 587] });
}
