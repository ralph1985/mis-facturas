import { InvoiceBreakdown } from "@/components/invoice-breakdown";
import { InvoiceSavedStamp } from "@/components/invoice-saved-stamp";
import {
  getInvoiceSaveReceipt,
  type InvoiceSaveSearchParams,
} from "@/lib/invoice-save-notice";
import Link from "next/link";
import { WaterPdfForm } from "@/components/water-pdf-form";
import { formatDate, formatEUR } from "@/lib/electricity-format";
import { safeHttpUrl } from "@/lib/electricity-validation";
import {
  formatWaterVolume,
  maskWaterContract,
  waterCostLabels,
  waterKindLabels,
} from "@/lib/water-bill";
import { saveWaterPdf } from "../actions";
import { loadWaterBill } from "../data";

const unitPrice = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 4,
  maximumFractionDigits: 6,
});

export default async function WaterBillPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<InvoiceSaveSearchParams>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const bill = await loadWaterBill(id);
  const receipt = getInvoiceSaveReceipt(query);
  const pdf = safeHttpUrl.safeParse(bill.pdfUrl);
  const details = [
    ["Emisión", formatDate(bill.issueDate)],
    ["Cargo", formatDate(bill.paymentDate)],
    [
      "Periodo",
      bill.periodStart && bill.periodEnd
        ? `${formatDate(bill.periodStart)} a ${formatDate(bill.periodEnd)}`
        : "—",
    ],
    ["Consumo", formatWaterVolume(bill.consumptionM3?.toNumber())],
    ["Lectura anterior", formatWaterVolume(bill.previousReadingM3?.toNumber())],
    ["Lectura actual", formatWaterVolume(bill.currentReadingM3?.toNumber())],
    ["Método de lectura", bill.readingMethod ?? "—"],
    ["Contrato", maskWaterContract(bill.contractNumber)],
  ];
  const breakdown =
    bill.kind === "ADVANCE"
      ? ([
          ["Anticipo de consumo", bill.totalAmount.minus(bill.vatAmount)],
          ["IVA", bill.vatAmount],
        ] as const)
      : ([
          ["Consumo", bill.consumptionAmount],
          ["Cuota de servicio fija", bill.serviceAmount],
          ["Cuotas suplementarias", bill.surchargeAmount],
          ["IVA", bill.vatAmount],
        ] as const);

  return (
    <>
      {receipt ? <InvoiceSavedStamp key={receipt} receipt={receipt} /> : null}
      <div className="page-heading">
        <h1>Factura de agua</h1>
        <Link href="/agua" className="button button-secondary">
          Volver a agua
        </Link>
      </div>
      <article className="card detail-card">
        <div className="detail-title">
          <div>
            <p className="badge">{waterKindLabels[bill.kind]}</p>
            <h2>{bill.provider}</h2>
            <p className="muted">{bill.invoiceNumber}</p>
          </div>
          <div>
            <p className="detail-total">
              {formatEUR(bill.totalAmount.toNumber())}
            </p>
            <p className="muted">Total facturado</p>
          </div>
        </div>
        {bill.amountDue !== null && !bill.amountDue.equals(bill.totalAmount) ? (
          <p className="water-amount-due">
            <strong>A pagar {formatEUR(bill.amountDue.toNumber())}</strong>
            {bill.creditAmount !== null
              ? ` · ${formatEUR(bill.creditAmount.toNumber())} a favor`
              : ""}
          </p>
        ) : null}
        {bill.original ? (
          <p>
            <Link className="table-link" href={`/agua/${bill.original.id}`}>
              Factura original {bill.original.invoiceNumber}
            </Link>
          </p>
        ) : null}
        {bill.corrections.map((related) => (
          <p key={related.id}>
            <Link className="table-link" href={`/agua/${related.id}`}>
              {waterKindLabels[related.kind]}
            </Link>
          </p>
        ))}
        <dl className="detail-list">
          {details.map(([label, value]) => (
            <div className="detail-item" key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <div className="gas-bill-breakdown">
          <InvoiceBreakdown title="Desglose" open>
            <dl className="gas-cost-list">
              {breakdown.map(([label, amount]) =>
                amount === null ? null : (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{formatEUR(amount.toNumber())}</dd>
                  </div>
                ),
              )}
            </dl>
          </InvoiceBreakdown>
        </div>
        {bill.lines.length ? (
          <div className="chart-data">
            <InvoiceBreakdown title="Ver servicios y tramos">
              <dl className="gas-cost-list">
                {bill.lines.map((line) => (
                  <div key={line.id}>
                    <dt>
                      {waterCostLabels[line.category]} ·{" "}
                      {line.kind === "USAGE"
                        ? `Bloque ${line.block}`
                        : "Cuota fija"}
                      <span className="muted">
                        {formatDate(line.periodStart)} a{" "}
                        {formatDate(line.periodEnd)}
                      </span>
                      {line.quantityM3 !== null && line.unitPrice !== null ? (
                        <span className="muted">
                          {formatWaterVolume(line.quantityM3.toNumber())} ×{" "}
                          {unitPrice.format(line.unitPrice.toNumber())} €/m³
                        </span>
                      ) : null}
                    </dt>
                    <dd>{formatEUR(line.amount.toNumber())}</dd>
                  </div>
                ))}
              </dl>
            </InvoiceBreakdown>
          </div>
        ) : null}
        <section className="gas-bill-breakdown" aria-label="PDF de la factura">
          {pdf.success && pdf.data ? (
            <a
              className="button button-secondary"
              href={pdf.data}
              target="_blank"
              rel="noreferrer"
            >
              Abrir PDF
            </a>
          ) : (
            <p className="muted">Enlace al PDF pendiente.</p>
          )}
          <WaterPdfForm
            action={saveWaterPdf.bind(null, bill.id)}
            initial={bill.pdfUrl ?? ""}
          />
        </section>
      </article>
    </>
  );
}
