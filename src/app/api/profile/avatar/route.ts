import { activityStats } from "@/lib/activity";
import { compressAvatar } from "@/lib/avatarImage";
import { sql } from "@/lib/db";
import { assertSameOrigin, bad, json, rateLimit } from "@/lib/http";
import { currentProfile } from "@/lib/session";

async function customAvatarOpen(profileId: string) {
  return (await activityStats(profileId)).seen >= 50;
}

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  if (!profile) return bad("Join first", 403);
  if (!(await customAvatarOpen(profile.id))) return bad("Unlocks at 50 movies", 403);
  if (!rateLimit(`avatar:${profile.id}`, 12, 60 * 60_000)) return bad("Slow down", 429);
  const form = await request.formData().catch(() => null);
  const file = form?.get("photo");
  if (!(file instanceof File)) return bad("Choose a photo");
  const bytes = Buffer.from(await file.arrayBuffer());
  let photo = "";
  try {
    photo = await compressAvatar(bytes);
  } catch (error) {
    return bad(error instanceof Error ? error.message : "Use a photo");
  }
  await sql("update profiles set avatar_photo = $1, updated_at = now() where id = $2", [photo, profile.id]);
  return json({ avatar_photo: photo });
}

export async function DELETE(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  if (!profile) return bad("Join first", 403);
  await sql("update profiles set avatar_photo = null, updated_at = now() where id = $1", [profile.id]);
  return json({ avatar_photo: null });
}
