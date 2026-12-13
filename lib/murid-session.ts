import { createHmac, timingSafeEqual } from "crypto";

const secret: string = process.env.ADMIN_SESSION_SECRET || "";

if (!secret) {
  throw new Error("ADMIN_SESSION_SECRET belum diatur di .env.local");
}

export function createMuridToken(userId: string) {
  const payload = Buffer.from(
    JSON.stringify({
      id: userId,
      role: "MURID",
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 8,
    })
  ).toString("base64url");

  const signature = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  return `${payload}.${signature}`;
}

export function verifyMuridToken(token: string) {
  try {
    const [payload, signature] = token.split(".");

    if (!payload || !signature) return null;

    const expected = createHmac("sha256", secret)
      .update(payload)
      .digest();

    const actual = Buffer.from(signature, "base64url");

    if (
      actual.length !== expected.length ||
      !timingSafeEqual(actual, expected)
    ) {
      return null;
    }

    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString()
    );

    if (data.role !== "MURID") return null;

    if (data.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}