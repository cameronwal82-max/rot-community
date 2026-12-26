import { sql } from "@/lib/db";
import { groupByToken, groupState } from "@/lib/groups";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { currentProfile } from "@/lib/session";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  await ensureSeeded();
  const profile = await currentProfile();
  if (!profile) return bad("Create a profile first", 401);
  const { token } = await context.params;
  const group = await groupByToken(token);
  if (!group) return bad("This share link is not valid", 404);
  await sql(
    "insert into group_members (group_id, profile_id) values ($1,$2) on conflict do nothing",
    [group.id, profile.id],
  );
  return json(await groupState(group, profile));
}
