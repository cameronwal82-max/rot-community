import { sql } from "@/lib/db";
import { canUseFeature } from "@/lib/features";
import { groupState, requireMember } from "@/lib/groups";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { cleanSeat } from "@/lib/safe";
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
    seat?: string | null;
    profileId?: string;
  } | null;
  if (body?.profileId && body.profileId !== profile.id) {
    return bad("You can only change your own plans", 403);
  }
  const showingId = body?.showingId ?? "";
  if (!/^[A-Za-z0-9|_.:-]{3,120}$/.test(showingId)) return bad("Unknown showing");
  const showing = await sql("select id from showings where id = $1 and active = true", [showingId]);
  if (!showing.length) return bad("Unknown showing", 404);

  const seatProvided = Boolean(body && Object.prototype.hasOwnProperty.call(body, "seat"));
  const seatText = typeof body?.seat === "string" ? body.seat.trim() : "";
  const seat = seatProvided && seatText ? cleanSeat(seatText) : null;
  if (seatProvided && seatText && !seat) return bad("Enter a seat like H12");

  if (body?.status === undefined && seatProvided) {
    const mine = await sql<{ status: string }>(
      "select status from attendance where group_id = $1 and showing_id = $2 and profile_id = $3",
      [group.id, showingId, profile.id],
    );
    if (mine[0]?.status !== "going") return bad("Mark this showing as going before saving a seat");
    await sql(
      "update attendance set seat = $4, updated_at = now() where group_id = $1 and showing_id = $2 and profile_id = $3 and status = 'going'",
      [group.id, showingId, profile.id, seat],
    );
    return json(await groupState(group, profile));
  }

  if (body?.status == null || body.status === "") {
    await sql("delete from attendance where group_id = $1 and showing_id = $2 and profile_id = $3", [
      group.id,
      showingId,
      profile.id,
    ]);
  } else if (body.status === "going" || body.status === "interested") {
    const nextSeat = body.status === "going" ? (seatProvided ? seat : undefined) : null;
    if (nextSeat === undefined) {
      await sql(
        `insert into attendance (group_id, showing_id, profile_id, status, updated_at)
         values ($1,$2,$3,$4,now())
         on conflict (group_id, showing_id, profile_id)
         do update set status = excluded.status, seat = case when excluded.status = 'going' then attendance.seat else null end, updated_at = now()`,
        [group.id, showingId, profile.id, body.status],
      );
    } else {
      await sql(
        `insert into attendance (group_id, showing_id, profile_id, status, seat, updated_at)
         values ($1,$2,$3,$4,$5,now())
         on conflict (group_id, showing_id, profile_id)
         do update set status = excluded.status, seat = excluded.seat, updated_at = now()`,
        [group.id, showingId, profile.id, body.status, nextSeat],
      );
    }
  } else {
    return bad("Choose going or interested");
  }
  return json(await groupState(group, profile));
}
