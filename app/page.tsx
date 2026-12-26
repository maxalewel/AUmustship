import Dashboard from "./dashboard";
import { getStatus, type ShipStatus } from "@/lib/status";

export const dynamic = "force-dynamic";

export default async function Home() {
  let initial: ShipStatus | null = null;
  try {
    initial = await getStatus();
  } catch {
    initial = null;
  }
  return <Dashboard initial={initial} />;
}
