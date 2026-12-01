const SESSION_COOKIE = "admin_auth";
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 8;

const encoder = new TextEncoder();

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlDecode(value: string): ArrayBuffer {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes.buffer;
}

async function getSigningKey(): Promise<CryptoKey> {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("ADMIN_SESSION_SECRET must contain at least 32 characters");
  }

  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function createAdminSession(): Promise<string> {
  const issuedAt = String(Math.floor(Date.now() / 1000));
  const signature = await crypto.subtle.sign(
    "HMAC",
    await getSigningKey(),
    encoder.encode(issuedAt),
  );

  return issuedAt + "." + base64UrlEncode(new Uint8Array(signature));
}

export async function verifyAdminSession(token?: string): Promise<boolean> {
  if (!token) return false;

  try {
    const parts = token.split(".");
    if (parts.length !== 2 || !parts[0] || !parts[1]) return false;

    const issuedAt = Number(parts[0]);
    const now = Math.floor(Date.now() / 1000);

    if (
      !Number.isSafeInteger(issuedAt) ||
      issuedAt > now + 60 ||
      now - issuedAt > ADMIN_SESSION_TTL_SECONDS
    ) {
      return false;
    }

    return await crypto.subtle.verify(
      "HMAC",
      await getSigningKey(),
      base64UrlDecode(parts[1]),
      encoder.encode(parts[0]),
    );
  } catch {
    return false;
  }
}

export async function isAdminRequest(request: Request): Promise<boolean> {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(SESSION_COOKIE + "="));

  if (!cookie) return false;

  const value = cookie.slice(SESSION_COOKIE.length + 1);
  try {
    return await verifyAdminSession(decodeURIComponent(value));
  } catch {
    return false;
  }
}
