import Link from "next/link";
import { getDb } from "@/lib/db";
import { formatDate, formatEUR, formatKwh } from "@/lib/electricity-format";
import { requireSession } from "@/lib/require-session";

export default async function GasBillsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string | string[] }>;
}) {
  await requireSession();
  const { year } = await searchParams;
  const bills = await getDb().gasBill.findMany({
    where: { home: { name: "Meco" } },
    orderBy: [{ issueDate: "desc" }, { id: "desc" }],
    select: {
      id: true,
      issueDate: true,
      invoiceNumber: true,
      provider: true,
      totalAmount: true,
      consumptionKwh: true,
    },
  });
  const years = [
    ...new Set(
      bills.map(({ issueDate }) => String(issueDate.getUTCFullYear())),
    ),
  ];
  const selectedYear =
    typeof year === "string" && years.includes(year) ? year : "";
  const visible = selectedYear
    ? bills.filter(
        ({ issueDate }) => String(issueDate.getUTCFullYear()) === selectedYear,
      )
    : bills;
  const total = visible.reduce(
    (sum, bill) => sum + Number(bill.totalAmount),
    0,
  );
  const consumption = visible.reduce(
    (sum, bill) => sum + Number(bill.consumptionKwh),
    0,
  );

  return (
    <>
      <div className="page-heading">
        <h1>Facturas de gas</h1>
        <Link href="/gas/nueva" className="button button-primary">
          Nueva factura de gas
        </Link>
      </div>
      <section className="card section-card" aria-label="Histórico de gas">
        {bills.length === 0 ? (
          <p className="empty-state">Todavía no hay facturas de gas.</p>
        ) : (
          <>
            <form className="filters" method="get">
              <div className="field">
                <label htmlFor="gas-year">Año de emisión</label>
                <select id="gas-year" name="year" defaultValue={selectedYear}>
                  <option value="">Todos los años</option>
                  {years.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="button button-secondary filter-submit"
              >
                Aplicar filtro
              </button>
            </form>
            <div className="section-header gas-summary">
              <p>
                <strong>{formatEUR(total)}</strong> de gasto
              </p>
              <p>
                <strong>{formatKwh(consumption)}</strong> facturados
              </p>
            </div>
            <ul className="gas-list">
              {visible.map((bill) => (
                <li key={bill.id}>
                  <Link href={`/gas/${bill.id}`}>
                    <span>
                      <strong>{bill.provider}</strong>
                      <span className="muted">
                        {formatDate(bill.issueDate)} · {bill.invoiceNumber}
                      </span>
                    </span>
                    <span>
                      <strong>{formatEUR(Number(bill.totalAmount))}</strong>
                      <span className="muted">
                        {formatKwh(Number(bill.consumptionKwh))}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
