import { requireSession } from "@/lib/require-session";
import { loadElectricityDashboard } from "./electricity-page-data";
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
  const [{ year }, electricity, gas] = await Promise.all([
    searchParams,
    loadElectricityDashboard(),
    loadGasBills(),
  ]);

  return (
    <AppShell>
      <EnergyDashboard
        electricity={electricity.bills}
        gas={gas}
        requestedYear={typeof year === "string" ? year : undefined}
        home={electricity.meco?.name ?? "Meco"}
      />
    </AppShell>
  );
}
