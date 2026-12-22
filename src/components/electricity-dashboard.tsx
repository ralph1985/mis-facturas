import Form from "next/form";
import Link from "next/link";
import {
  ArrowRightIcon,
  FlameIcon,
  DropIcon,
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
import { formatWaterUnitPrice, formatWaterVolume } from "@/lib/water-bill";
import { AnnualSummary } from "./annual-summary";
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
  return (
    <InvoiceList invoices={bills.map(electricityInvoice)} highlightEdited />
  );
}

type DashboardInvoice = Omit<InvoiceListItem, "href" | "supply" | "status"> & {
  id: string;
};

const yearOf = (date: Date) => date.getUTCFullYear();
const monthList = new Intl.ListFormat("es-ES");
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
  water,
  requestedYear,
  requestedComparisonYear,
  home,
}: {
  electricity: ElectricityDashboardBill[];
  gas: DashboardInvoice[];
  water: DashboardInvoice[];
  requestedYear?: string;
  requestedComparisonYear?: string;
  home: string;
}) {
  const years = [
    ...new Set(
      [...electricity, ...gas, ...water].map(({ issueDate }) =>
        yearOf(issueDate),
      ),
    ),
  ].sort((a, b) => b - a);
  const year =
    years.find((value) => String(value) === requestedYear) ??
    years[0] ??
    new Date().getUTCFullYear();
  const comparisonYears = years.filter((candidate) => candidate !== year);
  const selectedComparisonYear = comparisonYears.find(
    (candidate) => String(candidate) === requestedComparisonYear,
  );
  const comparisonYear =
    selectedComparisonYear ??
    comparisonYears.find((candidate) => candidate < year) ??
    comparisonYears[0] ??
    year - 1;
  const effective = selectEffectiveElectricityBills(electricity);
  const powerMonths = monthlyEnergy(effective, year);
  const gasMonths = monthlyEnergy(gas, year);
  const waterMonths = monthlyEnergy(water, year);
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
        monthlyEnergy(effective, comparisonYear),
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
      comparison: compareBillingMonths(
        gasMonths,
        monthlyEnergy(gas, comparisonYear),
      ),
    },
    {
      label: "Agua",
      kind: "water",
      Icon: DropIcon,
      href: `/agua?year=${year}`,
      add: null,
      totals: sumEnergy(waterMonths),
      latest: water.find(({ issueDate }) => yearOf(issueDate) === year)
        ?.issueDate,
      comparison: compareBillingMonths(
        waterMonths,
        monthlyEnergy(water, comparisonYear),
      ),
    },
  ];
  const total = supplies.reduce((sum, item) => sum + item.totals.cents, 0);
  const count = supplies.reduce((sum, item) => sum + item.totals.count, 0);
  const showShare =
    total > 0 && supplies.every(({ totals }) => totals.cents >= 0);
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
    ...water
      .filter(({ issueDate }) => yearOf(issueDate) === year)
      .map((bill): InvoiceListItem => ({
        ...bill,
        href: `/agua/${bill.id}`,
        supply: "Agua",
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
          <Form action="/" className="year-filter" scroll={false}>
            {selectedComparisonYear !== undefined ? (
              <input
                type="hidden"
                name="comparar"
                value={selectedComparisonYear}
              />
            ) : null}
            <div className="field">
              <label htmlFor="overview-year">Año de emisión</label>
              <select
                id="overview-year"
                key={year}
                name="year"
                defaultValue={year}
              >
                {years.map((value) => (
                  <option key={value}>{value}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="button button-secondary">
              Ver año
            </button>
          </Form>
        ) : null}
      </header>

      <AnnualSummary year={year}>
        <div className="energy-total">
          <h2>Gasto facturado en {year}</h2>
          <strong data-annual-figure>{formatEUR(total / 100)}</strong>
          <p data-annual-figure>
            {count} {count === 1 ? "factura" : "facturas"} · Electricidad, gas y
            agua
          </p>
          {showShare ? (
            <div className="total-split" aria-hidden="true" data-annual-figure>
              {supplies
                .filter(({ totals }) => totals.cents > 0)
                .map(({ kind, totals }) => (
                  <span
                    key={kind}
                    className={`supply-${kind}`}
                    style={{ width: `${(totals.cents / total) * 100}%` }}
                  />
                ))}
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
                  <p className="supply-amount" data-annual-figure>
                    {formatEUR(totals.cents / 100)}
                  </p>
                  <dl>
                    <div>
                      <dt>Consumo</dt>
                      <dd data-annual-figure>
                        {kind === "water"
                          ? formatWaterVolume(totals.litres / 1000)
                          : formatKwh(totals.wattHours / 1000)}
                      </dd>
                    </div>
                    <div>
                      <dt>Coste medio</dt>
                      <dd data-annual-figure>
                        {kind === "water"
                          ? formatWaterUnitPrice(
                              totals.cents / 100,
                              totals.litres / 1000,
                            )
                          : formatUnitPrice(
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
                {add ? (
                  <Link href={add} className="table-link">
                    Añadir
                    <span className="sr-only">
                      {" "}
                      factura de {label.toLowerCase()}
                    </span>
                  </Link>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </AnnualSummary>

      {count ? (
        <div className="energy-columns">
          <EnergyChart
            key={year}
            electricity={chartSeries(powerMonths)}
            gas={chartSeries(gasMonths)}
            water={chartSeries(waterMonths)}
            year={year}
          />
          <section
            className="card ledger-comparison"
            aria-labelledby="annual-comparison"
          >
            <h2 id="annual-comparison">Comparación con {comparisonYear}</h2>
            <p className="ledger-caption">
              Para cada suministro, solo cuentan los meses que tienen facturas
              en los dos años.
            </p>
            {comparisonYears.length ? (
              <Form
                action="/"
                className="year-filter comparison-year-filter"
                scroll={false}
              >
                <input type="hidden" name="year" value={year} />
                <div className="field">
                  <label htmlFor="comparison-year">Año de comparación</label>
                  <select
                    id="comparison-year"
                    key={comparisonYear}
                    name="comparar"
                    defaultValue={comparisonYear}
                  >
                    {comparisonYears.map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </div>
                <button type="submit" className="button button-secondary">
                  Comparar
                </button>
              </Form>
            ) : null}
            <div className="comparison-list">
              {supplies.map(({ kind, label, comparison }) => (
                <div key={kind} className={`comparison-group supply-${kind}`}>
                  <h3>
                    <span className="supply-mark" aria-hidden="true" />
                    {label}
                  </h3>
                  {comparison.months.length ? (
                    <>
                      <p>
                        {comparison.months.length === 1
                          ? "Mes comparado: "
                          : "Meses comparados: "}
                        {monthList.format(
                          comparison.months.map((month) =>
                            month.toLocaleLowerCase("es-ES"),
                          ),
                        )}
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
                              kind === "water"
                                ? comparison.current.litres
                                : comparison.current.wattHours,
                              kind === "water"
                                ? comparison.previous.litres
                                : comparison.previous.wattHours,
                              1000,
                              kind === "water" ? formatWaterVolume : formatKwh,
                            )}
                          </dd>
                        </div>
                      </dl>
                    </>
                  ) : (
                    <p>Sin facturas del mismo mes en ambos años.</p>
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
