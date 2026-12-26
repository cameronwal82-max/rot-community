import { sql } from "./db";
import { hashToken, safeEqual } from "./ids";

function adminCodes(): string[] {
  return [process.env.OWNER_ADMIN_CODE, process.env.OWNER_CLAIM_CODE]
    .map((value) => value?.trim() ?? "")
    .filter(Boolean);
}

export function ownerClaimConfigured(): boolean {
  return adminCodes().length > 0;
}

export function verifyAdminCode(code: string): boolean {
  const trimmed = code.trim();
  if (!trimmed) return false;
  const hashed = hashToken(trimmed);
  return adminCodes().some((expected) => safeEqual(hashed, hashToken(expected)));
}

export async function ownerProfileId(): Promise<string | null> {
  const rows = await sql<{ value: string }>("select value from app_meta where key = 'owner_profile_id'");
  return rows[0]?.value ?? null;
}

export async function isOwner(profileId: string): Promise<boolean> {
  const ownerId = await ownerProfileId();
  return Boolean(ownerId && ownerId === profileId);
}

export async function claimOwner(profileId: string, code: string): Promise<boolean> {
  if (!verifyAdminCode(code)) return false;
  await sql(
    `insert into app_meta (key, value, updated_at) values ('owner_profile_id', $1, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [profileId],
  );
  return true;
}
