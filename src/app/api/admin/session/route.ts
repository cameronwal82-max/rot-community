import { json } from "@/lib/http";
import { adminCodeConfigured, currentStaff } from "@/lib/staff";

export const dynamic = "force-dynamic";

export async function GET() {
  const staff = await currentStaff();
  return json({
    role: staff?.role ?? null,
    adminConfigured: adminCodeConfigured(),
  });
}
