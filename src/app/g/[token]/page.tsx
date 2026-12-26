import { CommunityApp } from "@/components/CommunityApp";

export default async function GroupPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <CommunityApp shareToken={token} />;
}
