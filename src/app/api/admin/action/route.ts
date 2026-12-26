import { sql } from "@/lib/db";
import { saveFeatureGates, type FeatureGates } from "@/lib/features";
import { assertSameOrigin, bad, json } from "@/lib/http";
import { newToken } from "@/lib/ids";
import { refreshListings } from "@/lib/refresh";
import { cleanName } from "@/lib/safe";
import { createCoAdminInvite, requireStaff, revokeCoAdmin } from "@/lib/staff";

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
