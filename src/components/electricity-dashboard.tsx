import Link from "next/link";
import {
  averageUnitPrice,
  electricitySummary,
  groupBillsByMonth,
  selectEffectiveElectricityBills,
} from "@/lib/electricity";
import {
  formatDate,
  formatEUR,
  formatKwh,
  formatUnitPrice,
} from "@/lib/electricity-format";
import type { ElectricityBillSummaryInput } from "@/lib/electricity";
import type { ElectricityDashboardBill } from "@/lib/electricity-dashboard";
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

const monthFormatter = new Intl.DateTimeFormat("es-ES", {
  month: "short",
  timeZone: "UTC",
});
const yearOf = (date: Date) => date.getUTCFullYear();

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
  const selectedYear =
    years.find((year) => String(year) === requestedYear) ??
    years[0] ??
    new Date().getUTCFullYear();

  const powerBills = selectEffectiveElectricityBills(electricity).filter(
    ({ issueDate }) => yearOf(issueDate) === selectedYear,
  );
  const power = electricitySummary(powerBills);
  const gasBills = gas.filter(
    ({ issueDate }) => yearOf(issueDate) === selectedYear,
  );
  const gasTotals = gasBills.reduce(
    (sum, bill) => ({
      amount: sum.amount + bill.totalAmount,
      consumption: sum.consumption + bill.consumptionKwh,
    }),
    { amount: 0, consumption: 0 },
  );

  const powerMonths = new Map(
    groupBillsByMonth(powerBills).map(({ month, totalAmount }) => [
      Number(month.slice(5)),
      totalAmount,
    ]),
  );
  const gasMonths = new Map<number, number>();
  for (const { issueDate, totalAmount } of gasBills) {
    const month = issueDate.getUTCMonth() + 1;
    gasMonths.set(month, (gasMonths.get(month) ?? 0) + totalAmount);
  }
  const maxAmount = Math.max(
    1,
    ...[...powerMonths.values(), ...gasMonths.values()].map(Math.abs),
  );
  const recent = [
    ...powerBills.map(electricityInvoice),
    ...gasBills.map((bill): InvoiceListItem => ({
      ...bill,
      href: `/gas/${bill.id}`,
      supply: "Gas",
    })),
  ]
    .sort((a, b) => b.issueDate.getTime() - a.issueDate.getTime())
    .slice(0, 5);
  const supplies = [
    {
      label: "Electricidad",
      kind: "electricity",
      href: `/facturas?year=${selectedYear}`,
      add: "/facturas/nueva",
      count: power.count,
      amount: power.totalAmount,
      consumption: power.totalConsumptionKwh,
      latest: powerBills[0]?.issueDate,
    },
    {
      label: "Gas",
      kind: "gas",
      href: `/gas?year=${selectedYear}`,
      add: "/gas/nueva",
      count: gasBills.length,
      amount: gasTotals.amount,
      consumption: gasTotals.consumption,
      latest: gasBills[0]?.issueDate,
    },
  ];

  return (
    <div className="energy-overview">
      <header className="page-heading energy-heading">
        <h1>Facturas de {home}</h1>
        {years.length > 0 ? (
          <form method="get" className="year-filter">
            <div className="field">
              <label htmlFor="overview-year">Año de emisión</label>
              <select
                id="overview-year"
                name="year"
                defaultValue={selectedYear}
              >
                {years.map((year) => (
                  <option key={year}>{year}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="button button-secondary">
              Ver año
            </button>
          </form>
        ) : null}
      </header>

      <section
        className="energy-summary"
        aria-label={`Resumen de ${selectedYear}`}
      >
        <div className="energy-total">
          <h2>Gasto facturado en {selectedYear}</h2>
          <strong>{formatEUR(power.totalAmount + gasTotals.amount)}</strong>
          <span className="muted">
            {power.count + gasBills.length} facturas de electricidad y gas
          </span>
        </div>
        <div className="energy-supplies">
          {supplies.map(
            ({
              label,
              kind,
              href,
              add,
              count,
              amount,
              consumption,
              latest,
            }) => (
              <article key={kind} className={`energy-supply supply-${kind}`}>
                <h2>{label}</h2>
                {count ? (
                  <>
                    <dl>
                      <div>
                        <dt>Importe</dt>
                        <dd>{formatEUR(amount)}</dd>
                      </div>
                      <div>
                        <dt>Consumo</dt>
                        <dd>{formatKwh(consumption)}</dd>
                      </div>
                      <div>
                        <dt>Coste medio</dt>
                        <dd>
                          {formatUnitPrice(
                            averageUnitPrice(amount, consumption),
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>Última emisión</dt>
                        <dd>{formatDate(latest)}</dd>
                      </div>
                    </dl>
                    <Link href={href} className="table-link">
                      Ver {count} {count === 1 ? "factura" : "facturas"}
                      <span className="sr-only"> de {label.toLowerCase()}</span>
                    </Link>
                  </>
                ) : (
                  <p className="muted">Sin facturas en {selectedYear}.</p>
                )}
                <Link href={add} className="table-link">
                  Añadir
                  <span className="sr-only">
                    {" "}
                    factura de {label.toLowerCase()}
                  </span>
                </Link>
              </article>
            ),
          )}
        </div>
      </section>

      {recent.length > 0 ? (
        <div className="energy-columns">
          <section
            className="card section-card energy-months"
            aria-labelledby="spend-title"
          >
            <div className="section-header">
              <h2 id="spend-title">Importe por mes de emisión</h2>
            </div>
            <table className="month-ledger">
              <thead>
                <tr>
                  <th scope="col">Mes</th>
                  <th scope="col">Electricidad</th>
                  <th scope="col">Gas</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: 12 }, (_, monthIndex) => {
                  const name = monthFormatter
                    .format(new Date(Date.UTC(selectedYear, monthIndex, 1)))
                    .replace(".", "");
                  return (
                    <tr key={name}>
                      <th scope="row">{name}</th>
                      {[powerMonths, gasMonths].map((months, index) => {
                        const amount = months.get(monthIndex + 1);
                        return (
                          <td key={index}>
                            <span
                              className={`month-amount ${index ? "supply-gas" : "supply-electricity"}`}
                            >
                              {amount === undefined ? "—" : formatEUR(amount)}
                              {amount !== undefined && amount > 0 ? (
                                <span
                                  className="month-bar"
                                  aria-hidden="true"
                                  style={{
                                    width: `${(amount / maxAmount) * 100}%`,
                                  }}
                                />
                              ) : null}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
          <section
            className="card section-card energy-recent"
            aria-labelledby="recent-title"
          >
            <div className="section-header">
              <h2 id="recent-title">Últimas facturas de {selectedYear}</h2>
            </div>
            <InvoiceList invoices={recent} />
          </section>
        </div>
      ) : null}
    </div>
  );
}
