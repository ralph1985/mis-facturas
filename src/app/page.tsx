import { requireSession } from "@/lib/require-session";
import { loadElectricityDashboard } from "./electricity-page-data";
import { loadWaterBills } from "./agua/data";
import { loadGasBills } from "./gas/data";
import { AppShell } from "@/components/app-navigation";
import { EnergyDashboard } from "@/components/electricity-dashboard";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string | string[] }>;
}) {
  await requireSession();
  const [{ year }, electricity, gas, water] = await Promise.all([
    searchParams,
    loadElectricityDashboard(),
    loadGasBills(),
    loadWaterBills(true),
  ]);

  return (
    <AppShell>
      <EnergyDashboard
        electricity={electricity.bills}
        gas={gas}
        water={water}
        requestedYear={typeof year === "string" ? year : undefined}
        home={electricity.meco?.name ?? "Meco"}
      />
    </AppShell>
  );
}
