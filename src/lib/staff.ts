import { cookies } from "next/headers";
import { sql } from "./db";
import { hashToken, newId, newToken, safeEqual } from "./ids";
import { claimOwner, ownerClaimConfigured } from "./owner";
import { currentProfile } from "./session";

export const ADMIN_COOKIE = "rot_admin";
export const COADMIN_COOKIE = "rot_coadmin";

export type StaffRole = "admin" | "coadmin";

export type StaffSession = {
  role: StaffRole;
  coAdminId: string | null;
};

function cookieFlags(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`;
}

export function staffCookie(name: string, token: string): string {
  return `${name}=${token}; ${cookieFlags()}`;
}

export function clearStaffCookie(name: string): string {
  return `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function adminCodeConfigured(): boolean {
  return ownerClaimConfigured();
}

export function verifyAdminCode(code: string): boolean {
  const expected = process.env.OWNER_CLAIM_CODE?.trim() ?? "";
  if (!expected || !code.trim()) return false;
  return safeEqual(hashToken(code.trim()), hashToken(expected));
}

async function readCookie(name: string): Promise<string | null> {
  const jar = await cookies();
  return jar.get(name)?.value ?? null;
}

export async function currentStaff(): Promise<StaffSession | null> {
  const adminToken = await readCookie(ADMIN_COOKIE);
  if (adminToken) {
    const rows = await sql<{ role: StaffRole; co_admin_id: string | null }>(
      `select role, co_admin_id from staff_sessions
       where token_hash = $1 and role = 'admin' and expires_at > now()`,
      [hashToken(adminToken)],
    );
    if (rows[0]) return { role: "admin", coAdminId: null };
  }
  const coToken = await readCookie(COADMIN_COOKIE);
  if (coToken) {
    const rows = await sql<{ role: StaffRole; co_admin_id: string | null }>(
      `select s.role, s.co_admin_id
       from staff_sessions s
       join co_admins c on c.id = s.co_admin_id
       where s.token_hash = $1 and s.role = 'coadmin' and s.expires_at > now() and c.revoked_at is null`,
      [hashToken(coToken)],
    );
    if (rows[0]) return { role: "coadmin", coAdminId: rows[0].co_admin_id };
  }
  return null;
}

export async function requireStaff(adminOnly = false): Promise<StaffSession | null> {
  const staff = await currentStaff();
  if (!staff) return null;
  if (adminOnly && staff.role !== "admin") return null;
  return staff;
}

async function createSession(role: StaffRole, coAdminId: string | null): Promise<string> {
  const token = newToken();
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60_000).toISOString();
  await sql(
    "insert into staff_sessions (token_hash, role, co_admin_id, expires_at) values ($1,$2,$3,$4)",
    [hashToken(token), role, coAdminId, expires],
  );
  return token;
}

export async function loginAdmin(code: string): Promise<string | null> {
  if (!verifyAdminCode(code)) return null;
  const profile = await currentProfile();
  if (profile) await claimOwner(profile.id, code);
  return createSession("admin", null);
}

export async function loginCoAdmin(invite: string): Promise<string | null> {
  const hash = hashToken(invite.trim());
  const rows = await sql<{ id: string; co_admin_id: string }>(
    `select i.id, i.co_admin_id
     from co_admin_invites i
     join co_admins c on c.id = i.co_admin_id
     where i.token_hash = $1 and i.used_at is null and i.revoked_at is null and c.revoked_at is null`,
    [hash],
  );
  if (!rows[0]) return null;
  await sql("update co_admin_invites set used_at = now() where id = $1 and used_at is null", [rows[0].id]);
  return createSession("coadmin", rows[0].co_admin_id);
}

export async function logoutStaff(role: StaffRole): Promise<void> {
  const token = await readCookie(role === "admin" ? ADMIN_COOKIE : COADMIN_COOKIE);
  if (token) await sql("delete from staff_sessions where token_hash = $1", [hashToken(token)]);
}

export async function createCoAdminInvite(label: string): Promise<{ id: string; invite: string }> {
  const id = newId("ca_");
  const inviteId = newId("ci_");
  const invite = newToken(18);
  await sql("insert into co_admins (id, label) values ($1,$2)", [id, label]);
  await sql("insert into co_admin_invites (id, co_admin_id, token_hash) values ($1,$2,$3)", [
    inviteId,
    id,
    hashToken(invite),
  ]);
  return { id, invite };
}

export async function revokeCoAdmin(id: string): Promise<void> {
  await sql("update co_admins set revoked_at = now() where id = $1", [id]);
  await sql("update co_admin_invites set revoked_at = now() where co_admin_id = $1 and used_at is null", [id]);
  await sql("delete from staff_sessions where co_admin_id = $1", [id]);
}
