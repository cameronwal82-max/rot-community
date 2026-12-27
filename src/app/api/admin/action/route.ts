import { sql } from "@/lib/db";
import { deleteMemberCompletely } from "@/lib/deleteMember";
import { saveFeatureGates, type FeatureGates } from "@/lib/features";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { newToken } from "@/lib/ids";
import { resetCustom } from "@/lib/shop";
import { refreshListings } from "@/lib/refresh";
import { cleanName } from "@/lib/safe";
import { createCoAdminInvite, requireStaff, revokeCoAdmin } from "@/lib/staff";
import { rotateTicketInvite } from "@/lib/ticketInvite";
import { approveExtraMovie, declineExtraMovie, reverseActivity, type ActivityKind } from "@/lib/activity";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const staff = await requireStaff();
  if (!staff) return bad("Admin sign-in required", 401);
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const action = typeof body?.action === "string" ? body.action : "";

  if (action === "refresh") {
    return json(await refreshListings({ force: true }));
  }

  if (action === "feature-gates") {
    if (staff.role !== "admin") return bad("Only the admin can change feature access", 403);
    const gates = (body?.gates ?? {}) as Partial<FeatureGates>;
    return json({ gates: await saveFeatureGates(gates) });
  }

  if (action === "reset-custom") {
    if (staff.role !== "admin") return bad("Only the admin can reset a custom item", 403);
    const profileId = typeof body?.profileId === "string" ? body.profileId : "";
    if (!profileId) return bad("Choose a member");
    await resetCustom(profileId);
    return json({ ok: true });
  }

  if (action === "reset-avatar") {
    if (staff.role !== "admin") return bad("Only the admin can reset an avatar", 403);
    const profileId = typeof body?.profileId === "string" ? body.profileId : "";
    if (!profileId) return bad("Choose a member");
    await sql("update profiles set avatar_photo = null, avatar_emoji = null, avatar_color = $2, updated_at = now() where id = $1", [
      profileId,
      "#8b1e2d",
    ]);
    return json({ ok: true });
  }

  if (action === "delete-member") {
    if (staff.role !== "admin") return bad("Only the admin can permanently delete a member", 403);
    const profileId = typeof body?.profileId === "string" ? body.profileId : "";
    if (!profileId) return bad("Choose a member");
    if (body?.confirm !== true) return bad("Confirm permanent delete");
    const deleted = await deleteMemberCompletely(profileId);
    if (!deleted) return bad("Unknown member", 404);
    return json({ ok: true });
  }

  if (action === "remove-member") {
    const profileId = typeof body?.profileId === "string" ? body.profileId : "";
    const groupId = typeof body?.groupId === "string" ? body.groupId : "";
    if (!profileId) return bad("Choose a member");
    if (groupId) {
      await sql("delete from attendance where group_id = $1 and profile_id = $2", [groupId, profileId]);
      await sql("delete from group_members where group_id = $1 and profile_id = $2", [groupId, profileId]);
    } else {
      await sql("delete from attendance where profile_id = $1", [profileId]);
      await sql("delete from group_members where profile_id = $1", [profileId]);
    }
    return json({ ok: true });
  }

  if (action === "delete-message") {
    const id = typeof body?.id === "string" ? body.id : "";
    const rows = await sql<{ recipient_id: string | null }>("select recipient_id from messages where id = $1", [id]);
    if (!rows[0]) return bad("Unknown message", 404);
    if (rows[0].recipient_id) return bad("Direct messages stay private", 403);
    await sql("delete from messages where id = $1 and recipient_id is null", [id]);
    return json({ ok: true });
  }

  if (action === "delete-recommendation") {
    const id = typeof body?.id === "string" ? body.id : "";
    await sql("delete from recommendations where id = $1", [id]);
    return json({ ok: true });
  }

  if (action === "tickets-seen") {
    if (staff.role !== "admin") return bad("Only the admin can view ticket requests", 403);
    await sql("update ticket_requests set admin_seen_at = now() where admin_seen_at is null");
    return json({ ok: true });
  }

  if (action === "rotate-ticket-invite") {
    if (staff.role !== "admin") return bad("Only the admin can manage the ticket invite", 403);
    return json({ ticketInvite: await rotateTicketInvite() });
  }

  if (action === "approve-extra-movie") {
    if (staff.role !== "admin") return bad("Only the admin can approve extra movies", 403);
    const id = typeof body?.id === "string" ? body.id : "";
    if (!id) return bad("Choose a request");
    try {
      return json(await approveExtraMovie(id));
    } catch (error) {
      return bad(error instanceof Error ? error.message : "Could not approve");
    }
  }

  if (action === "decline-extra-movie") {
    if (staff.role !== "admin") return bad("Only the admin can decline extra movies", 403);
    const id = typeof body?.id === "string" ? body.id : "";
    if (!id) return bad("Choose a request");
    await declineExtraMovie(id);
    return json({ ok: true });
  }

  if (action === "reverse-points") {
    if (staff.role !== "admin") return bad("Only the admin can remove points", 403);
    const profileId = typeof body?.profileId === "string" ? body.profileId : "";
    const kind = typeof body?.kind === "string" ? body.kind : "";
    const movieKey = typeof body?.movieKey === "string" ? body.movieKey : "";
    if (!profileId || !movieKey) return bad("Choose a point entry");
    if (!["seen", "review", "award", "recommend", "together"].includes(kind)) return bad("Unknown point type");
    await reverseActivity(profileId, kind as ActivityKind, movieKey);
    return json({ ok: true });
  }

  if (action === "rotate-share") {
    if (staff.role !== "admin") return bad("Only the admin can manage share links", 403);
    const groupId = typeof body?.groupId === "string" ? body.groupId : "";
    if (!groupId) return bad("Choose a group");
    const share = newToken(24);
    await sql("update groups set share_token = $1 where id = $2", [share, groupId]);
    return json({ shareToken: share });
  }

  if (action === "invite-coadmin") {
    if (staff.role !== "admin") return bad("Only the admin can manage co-admins", 403);
    const label = cleanName(body?.label) ?? "Co-admin";
    return json(await createCoAdminInvite(label));
  }

  if (action === "revoke-coadmin") {
    if (staff.role !== "admin") return bad("Only the admin can manage co-admins", 403);
    const id = typeof body?.id === "string" ? body.id : "";
    if (!id) return bad("Choose a co-admin");
    await revokeCoAdmin(id);
    return json({ ok: true });
  }

  return bad("Unknown action");
}
