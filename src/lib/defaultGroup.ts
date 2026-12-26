import { sql } from "./db";
import type { GroupRow } from "./groups";
import { newId, newToken } from "./ids";

export const DEFAULT_GROUP_NAME = "ROT Community";
const META_KEY = "default_group_id";

let pending: Promise<GroupRow> | null = null;

export async function ensureDefaultGroup(): Promise<GroupRow> {
  pending ??= establishDefaultGroup().finally(() => {
    pending = null;
  });
  return pending;
}

export async function addProfileToDefaultGroup(profileId: string): Promise<GroupRow> {
  const group = await ensureDefaultGroup();
  await sql("insert into group_members (group_id, profile_id) values ($1,$2) on conflict do nothing", [
    group.id,
    profileId,
  ]);
  return group;
}

async function establishDefaultGroup(): Promise<GroupRow> {
  const meta = await sql<{ value: string }>("select value from app_meta where key = $1", [META_KEY]);
  let group = meta[0]?.value ? await groupById(meta[0].value) : null;
  if (!group) group = await namedDefaultGroup();
  if (!group) {
    const id = newId("g_");
    const share = newToken(24);
    await sql("insert into groups (id, name, share_token, created_by) values ($1,$2,$3,null)", [
      id,
      DEFAULT_GROUP_NAME,
      share,
    ]);
    group = { id, name: DEFAULT_GROUP_NAME, share_token: share };
  }
  if (group.name !== DEFAULT_GROUP_NAME) {
    await sql("update groups set name = $1 where id = $2", [DEFAULT_GROUP_NAME, group.id]);
    group = { ...group, name: DEFAULT_GROUP_NAME };
  }
  await sql(
    `insert into app_meta (key, value) values ($1,$2)
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [META_KEY, group.id],
  );
  await sql(
    `insert into group_members (group_id, profile_id)
     select $1, p.id from profiles p
     on conflict do nothing`,
    [group.id],
  );
  return group;
}

async function groupById(id: string): Promise<GroupRow | null> {
  const rows = await sql<GroupRow>("select id, name, share_token from groups where id = $1", [id]);
  return rows[0] ?? null;
}

async function namedDefaultGroup(): Promise<GroupRow | null> {
  const rows = await sql<GroupRow>(
    `select g.id, g.name, g.share_token
     from groups g
     left join group_members m on m.group_id = g.id
     where g.name = $1
     group by g.id, g.name, g.share_token, g.created_at
     order by count(m.profile_id) desc, g.created_at asc
     limit 1`,
    [DEFAULT_GROUP_NAME],
  );
  return rows[0] ?? null;
}
