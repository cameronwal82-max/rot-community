import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { sql } from "./db";

async function encryptionKey(): Promise<Buffer> {
  const existing = await sql<{ value: string }>("select value from app_meta where key = 'token_key'");
  if (existing[0]?.value) return Buffer.from(existing[0].value, "hex");
  const key = randomBytes(32).toString("hex");
  await sql(
    `insert into app_meta (key, value) values ('token_key', $1)
     on conflict (key) do nothing`,
    [key],
  );
  const stored = await sql<{ value: string }>("select value from app_meta where key = 'token_key'");
  return Buffer.from(stored[0].value, "hex");
}

export async function encryptSecret(plain: string): Promise<string> {
  const key = await encryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}.${tag.toString("hex")}.${encrypted.toString("hex")}`;
}

export async function decryptSecret(payload: string): Promise<string> {
  const [ivHex, tagHex, dataHex] = payload.split(".");
  const key = await encryptionKey();
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]).toString("utf8");
}
