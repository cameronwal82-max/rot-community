import { sql } from "./db";
import { hashToken, safeEqual } from "./ids";

export function ownerClaimConfigured(): boolean {
  return Boolean(process.env.OWNER_CLAIM_CODE?.trim());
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
  const expected = process.env.OWNER_CLAIM_CODE?.trim() ?? "";
  if (!expected || !code.trim()) return false;
  if (!safeEqual(hashToken(code.trim()), hashToken(expected))) return false;
  await sql(
    `insert into app_meta (key, value, updated_at) values ('owner_profile_id', $1, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [profileId],
  );
  return true;
}
