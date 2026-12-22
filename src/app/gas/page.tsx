import Form from "next/form";
import Link from "next/link";
import { InvoiceList } from "@/components/invoice-list";
import { formatEUR, formatKwh } from "@/lib/electricity-format";
import { loadGasBills } from "./data";

export default async function GasBillsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string | string[] }>;
}) {
  const [{ year }, bills] = await Promise.all([searchParams, loadGasBills()]);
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
  const total = visible.reduce((sum, bill) => sum + bill.totalAmount, 0);
  const consumption = visible.reduce(
    (sum, bill) => sum + bill.consumptionKwh,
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
            <Form className="filters" action="/gas" scroll={false}>
              <div className="field">
                <label htmlFor="gas-year">Año de emisión</label>
                <select
                  id="gas-year"
                  key={selectedYear}
                  name="year"
                  defaultValue={selectedYear}
                >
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
            </Form>
            <div className="section-header gas-summary">
              <p>
                <strong>{formatEUR(total)}</strong> de gasto
              </p>
              <p>
                <strong>{formatKwh(consumption)}</strong> facturados
              </p>
            </div>
            <InvoiceList
              highlightEdited
              invoices={visible.map((bill) => ({
                ...bill,
                href: `/gas/${bill.id}`,
              }))}
            />
          </>
        )}
      </section>
    </>
  );
}
