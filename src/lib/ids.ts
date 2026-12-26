import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function newId(prefix = ""): string {
  return prefix + randomBytes(16).toString("hex");
}

export function newToken(bytes = 24): string {
  return randomBytes(bytes).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function showingId(input: {
  ticket?: string | null;
  slug: string;
  date: string;
  time: string;
}): string {
  if (input.ticket) {
    const code = input.ticket.split("/").pop();
    if (code) return code;
  }
  return `${input.slug}|${input.date}|${input.time}`;
}
