import { loadCatalog } from "@/lib/catalog";
import { json } from "@/lib/http";
import { refreshStatus } from "@/lib/refresh";

export const dynamic = "force-dynamic";

export async function GET() {
  const catalog = await loadCatalog();
  const status = await refreshStatus();
  return json({ ...catalog, refresh: status });
}
