import { sql } from "./db";
import { deleteActivity } from "./activity";
import { deleteShopData } from "./shop";

export async function deleteMemberCompletely(profileId: string): Promise<boolean> {
  const profiles = await sql<{ id: string }>("select id from profiles where id = $1", [profileId]);
  if (!profiles[0]) return false;

  const requests = await sql<{ id: string }>("select id from ticket_requests where requester_id = $1", [profileId]);
  for (const request of requests) {
    await sql("delete from ticket_messages where request_id = $1", [request.id]);
  }
  await sql("delete from ticket_messages where sender_id = $1", [profileId]);
  await sql("delete from ticket_requests where requester_id = $1", [profileId]);

  await sql(
    `update monthly_awards
     set recommender_id = null, recommender_name = 'A former member'
     where recommender_id = $1`,
    [profileId],
  );
  await sql("delete from recommendation_votes where profile_id = $1", [profileId]);
  const picks = await sql<{ id: string }>("select id from recommendations where profile_id = $1", [profileId]);
  for (const pick of picks) {
    await sql("delete from recommendation_votes where recommendation_id = $1", [pick.id]);
  }
  await sql("delete from recommendations where profile_id = $1", [profileId]);
  await sql("update profiles set avatar_photo = null where id = $1", [profileId]);
  await deleteShopData(profileId);
  await deleteActivity(profileId);
  await sql("delete from movie_reviews where profile_id = $1", [profileId]);
  await sql("delete from watched where profile_id = $1", [profileId]);
  await sql("delete from attendance where profile_id = $1", [profileId]);
  await sql("delete from movie_interest where profile_id = $1", [profileId]);
  await sql("delete from group_members where profile_id = $1", [profileId]);
  await sql("delete from messages where sender_id = $1 or recipient_id = $1", [profileId]);
  await sql("delete from chat_reads where profile_id = $1 or conversation = $1", [profileId]);
  await sql("delete from google_events where profile_id = $1", [profileId]);
  await sql("delete from oauth_states where profile_id = $1", [profileId]);
  await sql("delete from google_connections where profile_id = $1", [profileId]);
  await sql("update groups set created_by = null where created_by = $1", [profileId]);
  await sql("delete from app_meta where key = 'owner_profile_id' and value = $1", [profileId]);
  await sql("delete from profiles where id = $1", [profileId]);
  return true;
}
