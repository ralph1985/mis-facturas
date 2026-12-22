import Link from "next/link";
import {
  ArrowRightIcon,
  FlameIcon,
  LightningIcon,
} from "@phosphor-icons/react/ssr";
import {
  averageUnitPrice,
  selectEffectiveElectricityBills,
  type ElectricityBillSummaryInput,
} from "@/lib/electricity";
import {
  formatDate,
  formatEUR,
  formatKwh,
  formatUnitPrice,
} from "@/lib/electricity-format";
import {
  compareBillingMonths,
  monthlyEnergy,
  sumEnergy,
} from "@/lib/energy-period";
import type { ElectricityDashboardBill } from "@/lib/electricity-dashboard";
import { EnergyChart } from "./energy-chart";
import { InvoiceList, type InvoiceListItem } from "./invoice-list";

function electricityInvoice(
  bill: ElectricityBillSummaryInput,
): InvoiceListItem {
  return {
    ...bill,
    href: `/facturas/${bill.id}`,
    provider: bill.providerName,
    supply: "Electricidad",
    status:
      bill.status === "CANCELLED"
        ? "Anulada"
        : bill.status === "RECTIFICATIVE"
          ? "Rectificativa"
          : undefined,
  };
}

export function ElectricityInvoiceList({
  bills,
}: {
  bills: ElectricityDashboardBill[];
}) {
  return <InvoiceList invoices={bills.map(electricityInvoice)} />;
}

type GasInvoice = Omit<InvoiceListItem, "href" | "supply" | "status"> & {
  id: string;
};

const yearOf = (date: Date) => date.getUTCFullYear();
const signedPercent = new Intl.NumberFormat("es-ES", {
  style: "percent",
  signDisplay: "exceptZero",
  maximumFractionDigits: 1,
});

function comparisonLabel(
  current: number,
  previous: number,
  scale: number,
  format: (value: number) => string,
) {
  const change = current - previous;
  if (previous > 0) return signedPercent.format(change / previous);
  return `${change > 0 ? "+" : ""}${format(change / scale)}`;
}

export function EnergyDashboard({
  electricity,
  gas,
  requestedYear,
  home,
}: {
  electricity: ElectricityDashboardBill[];
  gas: GasInvoice[];
  requestedYear?: string;
  home: string;
}) {
  const years = [
    ...new Set(
      [...electricity, ...gas].map(({ issueDate }) => yearOf(issueDate)),
    ),
  ].sort((a, b) => b - a);
  const year =
    years.find((value) => String(value) === requestedYear) ??
    years[0] ??
    new Date().getUTCFullYear();
  const effective = selectEffectiveElectricityBills(electricity);
  const powerMonths = monthlyEnergy(effective, year);
  const gasMonths = monthlyEnergy(gas, year);
  const supplies = [
    {
      label: "Electricidad",
      kind: "electricity",
      Icon: LightningIcon,
      href: `/facturas?year=${year}`,
      add: "/facturas/nueva",
      totals: sumEnergy(powerMonths),
      latest: effective.find(({ issueDate }) => yearOf(issueDate) === year)
        ?.issueDate,
      comparison: compareBillingMonths(
        powerMonths,
        monthlyEnergy(effective, year - 1),
      ),
    },
    {
      label: "Gas",
      kind: "gas",
      Icon: FlameIcon,
      href: `/gas?year=${year}`,
      add: "/gas/nueva",
      totals: sumEnergy(gasMonths),
      latest: gas.find(({ issueDate }) => yearOf(issueDate) === year)
        ?.issueDate,
      comparison: compareBillingMonths(gasMonths, monthlyEnergy(gas, year - 1)),
    },
  ];
  const [power, gasSupply] = supplies;
  const total = power.totals.cents + gasSupply.totals.cents;
  const count = power.totals.count + gasSupply.totals.count;
  const share =
    total > 0 && supplies.every(({ totals }) => totals.cents >= 0)
      ? (power.totals.cents / total) * 100
      : null;
  const recent = [
    ...effective
      .filter(({ issueDate }) => yearOf(issueDate) === year)
      .map(electricityInvoice),
    ...gas
      .filter(({ issueDate }) => yearOf(issueDate) === year)
      .map((bill): InvoiceListItem => ({
        ...bill,
        href: `/gas/${bill.id}`,
        supply: "Gas",
      })),
  ]
    .sort((a, b) => b.issueDate.getTime() - a.issueDate.getTime())
    .slice(0, 5);
  const chartSeries = (months: typeof powerMonths) =>
    months.map((month) =>
      month
        ? { amount: month.cents / 100, consumption: month.wattHours / 1000 }
        : null,
    );

  return (
    <div className="energy-overview">
      <header className="page-heading energy-heading">
        <h1>Facturas de {home}</h1>
        {years.length > 0 ? (
          <form method="get" className="year-filter">
            <div className="field">
              <label htmlFor="overview-year">Año de emisión</label>
              <select id="overview-year" name="year" defaultValue={year}>
                {years.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="button button-secondary">
              Ver año
            </button>
          </form>
        ) : null}
      </header>

      <section className="energy-summary" aria-label={`Resumen de ${year}`}>
        <div className="energy-total">
          <h2>Gasto facturado en {year}</h2>
          <strong>{formatEUR(total / 100)}</strong>
          <p>
            {count} {count === 1 ? "factura" : "facturas"} · Electricidad y gas
          </p>
          {share !== null ? (
            <div className="total-split" aria-hidden="true">
              <span
                className="supply-electricity"
                style={{ width: `${share}%` }}
              />
              <span
                className="supply-gas"
                style={{ width: `${100 - share}%` }}
              />
            </div>
          ) : null}
        </div>
        <div className="energy-supplies">
          {supplies.map(({ label, kind, Icon, href, add, totals, latest }) => (
            <article key={kind} className={`energy-supply supply-${kind}`}>
              <h2>
                <Icon size={20} aria-hidden="true" />
                {label}
              </h2>
              {totals.count ? (
                <>
                  <p className="supply-amount">
                    {formatEUR(totals.cents / 100)}
                  </p>
                  <dl>
                    <div>
                      <dt>Consumo</dt>
                      <dd>{formatKwh(totals.wattHours / 1000)}</dd>
                    </div>
                    <div>
                      <dt>Coste medio</dt>
                      <dd>
                        {formatUnitPrice(
                          averageUnitPrice(
                            totals.cents / 100,
                            totals.wattHours / 1000,
                          ),
                        )}
                      </dd>
                    </div>
                  </dl>
                  <p className="supply-latest">
                    Última emisión{" "}
                    <time dateTime={latest?.toISOString().slice(0, 10)}>
                      {formatDate(latest)}
                    </time>
                  </p>
                </>
              ) : (
                <p className="supply-latest">Sin facturas en {year}.</p>
              )}
              <div className="supply-actions">
                {totals.count ? (
                  <Link href={href} className="table-link">
                    Ver facturas
                    <span className="sr-only"> de {label.toLowerCase()}</span>
                    <ArrowRightIcon size={15} aria-hidden="true" />
                  </Link>
                ) : null}
                <Link href={add} className="table-link">
                  Añadir
                  <span className="sr-only">
                    {" "}
                    factura de {label.toLowerCase()}
                  </span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {count ? (
        <div className="energy-columns">
          <EnergyChart
            key={year}
            electricity={chartSeries(powerMonths)}
            gas={chartSeries(gasMonths)}
            year={year}
          />
          <section
            className="card ledger-comparison"
            aria-labelledby="annual-comparison"
          >
            <h2 id="annual-comparison">Comparación con {year - 1}</h2>
            <p className="ledger-caption">
              Solo meses con facturas en ambos años.
            </p>
            <div className="comparison-list">
              {supplies.map(({ kind, label, comparison }) => (
                <div key={kind} className={`comparison-group supply-${kind}`}>
                  <h3>
                    <span className="supply-mark" aria-hidden="true" />
                    {label}
                  </h3>
                  {comparison.monthCount ? (
                    <>
                      <p>
                        {comparison.monthCount}{" "}
                        {comparison.monthCount === 1
                          ? "mes en común"
                          : "meses en común"}
                      </p>
                      <dl>
                        <div>
                          <dt>Gasto</dt>
                          <dd>
                            {comparisonLabel(
                              comparison.current.cents,
                              comparison.previous.cents,
                              100,
                              formatEUR,
                            )}
                          </dd>
                        </div>
                        <div>
                          <dt>Consumo</dt>
                          <dd>
                            {comparisonLabel(
                              comparison.current.wattHours,
                              comparison.previous.wattHours,
                              1000,
                              formatKwh,
                            )}
                          </dd>
                        </div>
                      </dl>
                    </>
                  ) : (
                    <p>Sin meses en común.</p>
                  )}
                </div>
              ))}
            </div>
          </section>
          <section
            className="card section-card energy-recent"
            aria-labelledby="recent-title"
          >
            <div className="section-header">
              <h2 id="recent-title">Últimas facturas</h2>
            </div>
            <InvoiceList invoices={recent} />
          </section>
        </div>
      ) : null}
    </div>
  );
}
