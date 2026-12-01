import { createHmac, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";

const scrypt = promisify(scryptCallback);
const COOKIE = "elayen_customer";
const TTL = 60 * 60 * 24 * 30;

function secret() {
  const value = process.env.CUSTOMER_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("CUSTOMER_SESSION_SECRET must contain at least 32 characters");
  return value;
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("base64url");
  const derived = await scrypt(password, salt, 64) as Buffer;
  return `${salt}:${derived.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, encoded] = stored.split(":");
  if (!salt || !encoded) return false;
  const expected = Buffer.from(encoded, "base64url");
  const actual = await scrypt(password, salt, 64) as Buffer;
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function createCustomerToken(customerId: number) {
  const payload = `${customerId}.${Date.now() + TTL * 1000}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyCustomerToken(token?: string) {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [idText, expiryText, signature] = parts;
  const payload = `${idText}.${expiryText}`;
  const id = Number(idText);
  const expiry = Number(expiryText);
  if (!Number.isSafeInteger(id) || id < 1 || !Number.isSafeInteger(expiry) || expiry < Date.now()) return null;
  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  return id;
}

export async function getCustomerId() {
  const jar = await cookies();
  return verifyCustomerToken(jar.get(COOKIE)?.value);
}

export function setCustomerCookie(response: import("next/server").NextResponse, customerId: number) {
  response.cookies.set(COOKIE, createCustomerToken(customerId), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    maxAge: TTL, path: "/",
  });
}

export function clearCustomerCookie(response: import("next/server").NextResponse) {
  response.cookies.set(COOKIE, "", {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    expires: new Date(0), path: "/",
  });
}
