import { sql } from "./db";

export type UnreadCounts = {
  total: number;
  group: number;
  dms: Record<string, number>;
};

export async function unreadCounts(groupId: string, profileId: string): Promise<UnreadCounts> {
  const reads = await sql<{ conversation: string; last_read_at: string }>(
    "select conversation, last_read_at::text as last_read_at from chat_reads where profile_id = $1 and group_id = $2",
    [profileId, groupId],
  );
  const lastRead = new Map(reads.map((row) => [row.conversation, row.last_read_at]));
  const groupSince = lastRead.get("group") ?? "1970-01-01";
  const groupRows = await sql<{ n: number }>(
    `select count(*) as n from messages
     where group_id = $1 and recipient_id is null and sender_id <> $2 and created_at > $3`,
    [groupId, profileId, groupSince],
  );
  const dmRows = await sql<{ sender_id: string; created_at: string }>(
    `select sender_id, created_at::text as created_at from messages
     where group_id = $1 and recipient_id = $2`,
    [groupId, profileId],
  );
  const dms: Record<string, number> = {};
  for (const row of dmRows) {
    const since = lastRead.get(row.sender_id) ?? "1970-01-01";
    if (row.created_at > since) dms[row.sender_id] = (dms[row.sender_id] ?? 0) + 1;
  }
  const group = Number(groupRows[0]?.n ?? 0);
  const total = group + Object.values(dms).reduce((sum, count) => sum + count, 0);
  return { total, group, dms };
}

export async function markConversationRead(groupId: string, profileId: string, conversation: string) {
  await sql(
    `insert into chat_reads (profile_id, group_id, conversation, last_read_at)
     values ($1, $2, $3, now())
     on conflict (profile_id, group_id, conversation)
     do update set last_read_at = excluded.last_read_at`,
    [profileId, groupId, conversation],
  );
}
