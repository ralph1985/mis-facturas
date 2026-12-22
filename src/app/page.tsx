import { Suspense } from "react";
import { requireSession } from "@/lib/require-session";
import { loadElectricityDashboard } from "./electricity-page-data";
import { loadWaterBills } from "./agua/data";
import { loadGasBills } from "./gas/data";
import { AppShell } from "@/components/app-navigation";
import { EnergyDashboard } from "@/components/electricity-dashboard";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{
  year?: string | string[];
  comparar?: string | string[];
}>;

export default async function HomePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await requireSession();
  return (
    <AppShell>
      <Suspense fallback={<DashboardLoading />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}

function DashboardLoading() {
  return (
    <div className="dashboard-loading">
      <div className="page-heading">
        <h1>Facturas de Meco</h1>
      </div>
      <p className="muted" role="status">
        Cargando resumen…
      </p>
      <div className="card dashboard-loading-card" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const [{ year, comparar }, electricity, gas, water] = await Promise.all([
    searchParams,
    loadElectricityDashboard(),
    loadGasBills(),
    loadWaterBills(true),
  ]);

  return (
    <div className="app-tab-content">
      <EnergyDashboard
        electricity={electricity.bills}
        gas={gas}
        water={water}
        requestedYear={typeof year === "string" ? year : undefined}
        requestedComparisonYear={
          typeof comparar === "string" ? comparar : undefined
        }
        home={electricity.meco?.name ?? "Meco"}
      />
    </div>
  );
}
