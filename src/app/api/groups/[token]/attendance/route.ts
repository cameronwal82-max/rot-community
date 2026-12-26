import { sql } from "@/lib/db";
import { canUseFeature } from "@/lib/features";
import { groupState, requireMember } from "@/lib/groups";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  const { token } = await context.params;
  const group = await requireMember(token, profile);
  if (!group || !profile) return bad("Join this group first", 403);
  if (!(await canUseFeature(profile, "attendance"))) return bad("Set a password to share attendance", 403);
  const body = (await request.json().catch(() => null)) as {
    showingId?: string;
    status?: string | null;
    profileId?: string;
  } | null;
  if (body?.profileId && body.profileId !== profile.id) {
    return bad("You can only change your own plans", 403);
  }
  const showingId = body?.showingId ?? "";
  if (!/^[A-Za-z0-9|_.:-]{3,120}$/.test(showingId)) return bad("Unknown showing");
  const showing = await sql("select id from showings where id = $1 and active = true", [showingId]);
  if (!showing.length) return bad("Unknown showing", 404);

  if (body?.status == null || body.status === "") {
    await sql("delete from attendance where group_id = $1 and showing_id = $2 and profile_id = $3", [
      group.id,
      showingId,
      profile.id,
    ]);
  } else if (body.status === "going" || body.status === "interested") {
    await sql(
      `insert into attendance (group_id, showing_id, profile_id, status, updated_at)
       values ($1,$2,$3,$4,now())
       on conflict (group_id, showing_id, profile_id)
       do update set status = excluded.status, updated_at = now()`,
      [group.id, showingId, profile.id, body.status],
    );
  } else {
    return bad("Choose going or interested");
  }
  return json(await groupState(group, profile));
}
