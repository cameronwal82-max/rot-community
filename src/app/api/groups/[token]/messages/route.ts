import { markConversationRead, unreadCounts } from "@/lib/chatReads";
import { sql } from "@/lib/db";
import { ensureDefaultGroup } from "@/lib/defaultGroup";
import { canUseFeature } from "@/lib/features";
import { requireMember } from "@/lib/groups";
import { assertSameOrigin, bad, json, rateLimit } from "@/lib/http";
import { newId } from "@/lib/ids";
import { cleanBody } from "@/lib/safe";
import { currentProfile } from "@/lib/session";

export const dynamic = "force-dynamic";

type MessageRow = {
  id: string;
  sender_id: string;
  recipient_id: string | null;
  body: string;
  created_at: string;
  display_name: string;
  first_name: string | null;
  nickname: string | null;
  tag_style: string | null;
  avatar_emoji: string | null;
  avatar_color: string;
  avatar_photo: string | null;
};

async function memberIds(groupId: string): Promise<Set<string>> {
  const rows = await sql<{ profile_id: string }>("select profile_id from group_members where group_id = $1", [groupId]);
  return new Set(rows.map((r) => r.profile_id));
}

export async function GET(request: Request, context: { params: Promise<{ token: string }> }) {
  const profile = await currentProfile();
  const { token } = await context.params;
  if (profile) await ensureDefaultGroup();
  const group = await requireMember(token, profile);
  if (!group || !profile) return bad("Join this group first", 403);
  if (!(await canUseFeature(profile, "messages"))) return bad("Create an optional login to save and access messages", 403);
  const url = new URL(request.url);
  if (url.searchParams.get("unread") === "1") return json(await unreadCounts(group.id, profile.id));
  const withId = url.searchParams.get("with");
  const after = url.searchParams.get("after");

  if (withId) {
    const members = await memberIds(group.id);
    if (!members.has(withId) || withId === profile.id) return bad("Unknown member", 404);
    const rows = await sql<MessageRow>(
      `select m.id, m.sender_id, m.recipient_id, m.body, m.created_at::text, p.display_name, p.first_name, p.nickname, p.tag_style, p.avatar_emoji, p.avatar_color, p.avatar_photo
       from messages m join profiles p on p.id = m.sender_id
       where m.group_id = $1
         and m.recipient_id is not null
         and ((m.sender_id = $2 and m.recipient_id = $3) or (m.sender_id = $3 and m.recipient_id = $2))
         and ($4::text is null or m.created_at > $4::timestamptz)
       order by m.created_at
       limit 200`,
      [group.id, profile.id, withId, after],
    );
    return json({ messages: rows });
  }

  const rows = await sql<MessageRow>(
    `select m.id, m.sender_id, m.recipient_id, m.body, m.created_at::text, p.display_name, p.first_name, p.nickname, p.tag_style, p.avatar_emoji, p.avatar_color, p.avatar_photo
     from messages m join profiles p on p.id = m.sender_id
     where m.group_id = $1 and m.recipient_id is null
       and ($2::text is null or m.created_at > $2::timestamptz)
     order by m.created_at
     limit 200`,
    [group.id, after],
  );
  return json({ messages: rows });
}

export async function POST(request: Request, context: { params: Promise<{ token: string }> }) {
  const blocked = assertSameOrigin(request);
  if (blocked) return blocked;
  const profile = await currentProfile();
  const { token } = await context.params;
  if (profile) await ensureDefaultGroup();
  const group = await requireMember(token, profile);
  if (!group || !profile) return bad("Join this group first", 403);
  if (!(await canUseFeature(profile, "messages"))) return bad("Create an optional login to save and access messages", 403);
  if (!rateLimit(`msg:${profile.id}`, 30, 60_000)) return bad("Slow down a little", 429);
  const payload = (await request.json().catch(() => null)) as { body?: string; recipientId?: string | null; read?: string } | null;
  if (typeof payload?.read === "string" && payload.read) {
    const conversation = payload.read;
    if (conversation !== "group") {
      const members = await memberIds(group.id);
      if (!members.has(conversation) || conversation === profile.id) return bad("Unknown member", 404);
    }
    await markConversationRead(group.id, profile.id, conversation);
    return json(await unreadCounts(group.id, profile.id));
  }
  const body = cleanBody(payload?.body);
  if (!body) return bad("Write a message");
  const recipient = payload?.recipientId ?? null;
  if (recipient) {
    const members = await memberIds(group.id);
    if (!members.has(recipient) || recipient === profile.id) return bad("Unknown member", 404);
  }
  const id = newId("m_");
  await sql(
    "insert into messages (id, group_id, sender_id, recipient_id, body) values ($1,$2,$3,$4,$5)",
    [id, group.id, profile.id, recipient, body],
  );
  return json({ id });
}
