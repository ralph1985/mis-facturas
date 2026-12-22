import Form from "next/form";
import { InvoiceList, type InvoiceListItem } from "@/components/invoice-list";
import { formatEUR } from "@/lib/electricity-format";
import {
  effectiveWaterBills,
  formatWaterVolume,
  waterKindLabels,
} from "@/lib/water-bill";
import { loadWaterBills } from "./data";

export default async function WaterPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string | string[] }>;
}) {
  const [{ year }, bills] = await Promise.all([searchParams, loadWaterBills()]);
  const years = [
    ...new Set(
      bills.map(({ issueDate }) => String(issueDate.getUTCFullYear())),
    ),
  ];
  const selected = typeof year === "string" && years.includes(year) ? year : "";
  const visible = selected
    ? bills.filter(
        ({ issueDate }) => String(issueDate.getUTCFullYear()) === selected,
      )
    : bills;
  const effective = effectiveWaterBills(visible);
  const effectiveIds = new Set(effective.map(({ id }) => id));
  const other = visible.filter(({ id }) => !effectiveIds.has(id));
  const totals = effective.reduce(
    (total, bill) => ({
      cents: total.cents + Math.round(bill.totalAmount * 100),
      litres: total.litres + Math.round((bill.consumptionM3 ?? 0) * 1000),
    }),
    { cents: 0, litres: 0 },
  );
  function invoice(bill: (typeof bills)[number]): InvoiceListItem {
    return {
      ...bill,
      href: `/agua/${bill.id}`,
      status: bill.kind === "NORMAL" ? undefined : waterKindLabels[bill.kind],
    };
  }

  return (
    <>
      <div className="page-heading">
        <h1>Facturas de agua</h1>
      </div>
      <section className="card section-card" aria-labelledby="water-list">
        <h2 id="water-list">Facturas vigentes</h2>
        {bills.length > 0 ? (
          <Form className="filters" action="/agua" scroll={false}>
            <div className="field">
              <label htmlFor="water-year">Año de emisión</label>
              <select
                id="water-year"
                key={selected}
                name="year"
                defaultValue={selected}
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
        ) : null}
        {effective.length ? (
          <>
            <div className="section-header gas-summary">
              <p>
                <strong>{formatEUR(totals.cents / 100)}</strong> facturados
              </p>
              <p>
                <strong>{formatWaterVolume(totals.litres / 1000)}</strong> de
                consumo
              </p>
            </div>
            <InvoiceList invoices={effective.map(invoice)} highlightEdited />
          </>
        ) : (
          <p className="empty-state">
            No hay facturas vigentes en este periodo.
          </p>
        )}
      </section>
      {other.length > 0 ? (
        <section className="card section-card" aria-labelledby="water-other">
          <div className="section-header">
            <h2 id="water-other">Anulaciones y anticipos</h2>
          </div>
          <p className="muted">Fuera del total de facturación y consumo.</p>
          <InvoiceList invoices={other.map(invoice)} highlightEdited />
        </section>
      ) : null}
    </>
  );
}
