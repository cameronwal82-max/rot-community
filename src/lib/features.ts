import { sql } from "./db";
import type { Profile } from "./session";

export const EXTRA_FEATURES = ["messages", "attendance", "seen", "recommendations", "googleCalendar"] as const;
export type ExtraFeature = (typeof EXTRA_FEATURES)[number];
export type FeatureGates = Record<ExtraFeature, boolean>;

export const DEFAULT_GATES: FeatureGates = {
  messages: true,
  attendance: true,
  seen: true,
  recommendations: true,
  googleCalendar: true,
};

export const FEATURE_LABELS: Record<ExtraFeature, string> = {
  messages: "Direct messages and group chat",
  attendance: "Sharing attendance and who's going",
  seen: "Seen-it tracking",
  recommendations: "Recommendations",
  googleCalendar: "Direct Google Calendar connection",
};

export async function featureGates(): Promise<FeatureGates> {
  const rows = await sql<{ value: string }>("select value from app_meta where key = 'feature_gates'");
  if (!rows[0]?.value) return { ...DEFAULT_GATES };
  try {
    const parsed = JSON.parse(rows[0].value) as Partial<FeatureGates>;
    return {
      messages: parsed.messages ?? true,
      attendance: parsed.attendance ?? true,
      seen: parsed.seen ?? true,
      recommendations: parsed.recommendations ?? true,
      googleCalendar: parsed.googleCalendar ?? true,
    };
  } catch {
    return { ...DEFAULT_GATES };
  }
}

export async function saveFeatureGates(next: Partial<FeatureGates>): Promise<FeatureGates> {
  const current = await featureGates();
  const gates: FeatureGates = {
    messages: next.messages ?? current.messages,
    attendance: next.attendance ?? current.attendance,
    seen: next.seen ?? current.seen,
    recommendations: next.recommendations ?? current.recommendations,
    googleCalendar: next.googleCalendar ?? current.googleCalendar,
  };
  await sql(
    `insert into app_meta (key, value) values ('feature_gates', $1)
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [JSON.stringify(gates)],
  );
  return gates;
}

export async function canUseFeature(profile: Profile | null, feature: ExtraFeature): Promise<boolean> {
  if (!profile) return false;
  const gates = await featureGates();
  if (!gates[feature]) return true;
  return Boolean(profile.has_password);
}

export async function featureAccess(profile: Profile | null): Promise<Record<ExtraFeature, boolean>> {
  const gates = await featureGates();
  const unlocked = Boolean(profile?.has_password);
  return {
    messages: Boolean(profile) && (!gates.messages || unlocked),
    attendance: Boolean(profile) && (!gates.attendance || unlocked),
    seen: Boolean(profile) && (!gates.seen || unlocked),
    recommendations: Boolean(profile) && (!gates.recommendations || unlocked),
    googleCalendar: Boolean(profile) && (!gates.googleCalendar || unlocked),
  };
}
