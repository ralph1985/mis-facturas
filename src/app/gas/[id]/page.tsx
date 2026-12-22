import { InvoiceBreakdown } from "@/components/invoice-breakdown";
import { InvoiceSavedStamp } from "@/components/invoice-saved-stamp";
import {
  getInvoiceSaveReceipt,
  type InvoiceSaveSearchParams,
} from "@/lib/invoice-save-notice";
import Link from "next/link";
import {
  formatDate,
  formatEUR,
  formatKwh,
  maskCups,
} from "@/lib/electricity-format";
import { gasRateLabels, gasReadingLabels } from "@/lib/gas-bill";
import { safeHttpUrl } from "@/lib/electricity-validation";
import { loadGasBill } from "../data";

const volumeFormatter = new Intl.NumberFormat("es-ES", {
  maximumFractionDigits: 3,
});

const rateFormatter = new Intl.NumberFormat("es-ES", {
  maximumFractionDigits: 6,
});

function readingDetails(
  volume: string | undefined,
  date: Date | null,
  type: string | null,
) {
  const readingType = Object.entries(gasReadingLabels).find(
    ([key]) => key === type,
  )?.[1];
  return (
    [
      volume === undefined
        ? null
        : `${volumeFormatter.format(Number(volume))} m³`,
      date ? formatDate(date) : null,
      readingType,
    ]
      .filter(Boolean)
      .join(" · ") || "—"
  );
}

export default async function GasBillPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<InvoiceSaveSearchParams>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const bill = await loadGasBill(id);
  const receipt = getInvoiceSaveReceipt(query);
  const pdf = safeHttpUrl.safeParse(bill.pdfUrl);
  const details = [
    ["Emisión", formatDate(bill.issueDate)],
    ["Cargo", formatDate(bill.paymentDate)],
    [
      "Periodo",
      bill.periodStart && bill.periodEnd
        ? `${formatDate(bill.periodStart)} – ${formatDate(bill.periodEnd)}`
        : "—",
    ],
    ["Consumo facturado", formatKwh(Number(bill.consumptionKwh))],
    [
      "Volumen medido",
      bill.volumeM3 === null
        ? "—"
        : `${volumeFormatter.format(Number(bill.volumeM3))} m³`,
    ],
    ["Días facturados", bill.periodDays ?? "—"],
    [
      "Tarifa",
      [bill.tariff, bill.accessTariff].filter(Boolean).join(" · ") || "—",
    ],
    [
      "Lectura anterior",
      readingDetails(
        bill.previousReadingM3?.toString(),
        bill.previousReadingDate,
        bill.previousReadingType,
      ),
    ],
    [
      "Lectura actual",
      readingDetails(
        bill.currentReadingM3?.toString(),
        bill.currentReadingDate,
        bill.currentReadingType,
      ),
    ],
    [
      "Factor de conversión",
      bill.conversionFactor === null
        ? "—"
        : `${rateFormatter.format(Number(bill.conversionFactor))} kWh/m³`,
    ],
    ["CUPS", maskCups(bill.cups)],
  ];
  const breakdownTotal = bill.costLines.reduce(
    (sum, { amount }) => sum.plus(amount),
    bill.totalAmount.minus(bill.totalAmount),
  );

  return (
    <>
      {receipt ? <InvoiceSavedStamp key={receipt} receipt={receipt} /> : null}
      <div className="page-heading">
        <h1>Factura de gas</h1>
        <div className="form-actions">
          <Link href="/gas" className="button button-secondary">
            Volver a gas
          </Link>
          <Link
            href={`/gas/${bill.id}/editar`}
            className="button button-primary"
          >
            Editar factura
          </Link>
        </div>
      </div>
      <article className="card detail-card">
        <div className="detail-title">
          <div>
            <h2>{bill.provider}</h2>
            <p className="muted">{bill.invoiceNumber}</p>
          </div>
          <p className="detail-total">{formatEUR(Number(bill.totalAmount))}</p>
        </div>
        <dl className="detail-list">
          {details.map(([label, value]) => (
            <div className="detail-item" key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {bill.costLines.length > 0 ? (
          <div className="gas-bill-breakdown">
            <InvoiceBreakdown title="Desglose de costes" open>
              <dl className="gas-cost-list">
                {bill.costLines.map((line) => (
                  <div key={line.id}>
                    <dt>
                      {line.description}
                      {line.periodStart && line.periodEnd ? (
                        <span className="muted">
                          {formatDate(line.periodStart)} –{" "}
                          {formatDate(line.periodEnd)}
                        </span>
                      ) : null}
                      {line.quantity !== null &&
                      line.unitPrice !== null &&
                      line.rateUnit ? (
                        <span className="muted">
                          {line.rateUnit === "PERCENT"
                            ? formatEUR(Number(line.quantity))
                            : volumeFormatter.format(Number(line.quantity))}
                          {line.rateUnit === "DAY"
                            ? " días"
                            : line.rateUnit === "KWH"
                              ? " kWh"
                              : ""}
                          {" × "}
                          {rateFormatter.format(Number(line.unitPrice))}{" "}
                          {gasRateLabels[line.rateUnit]}
                        </span>
                      ) : null}
                    </dt>
                    <dd>{formatEUR(Number(line.amount))}</dd>
                  </div>
                ))}
              </dl>
              {!breakdownTotal.equals(bill.totalAmount) ? (
                <p className="muted">
                  El desglose suma {formatEUR(Number(breakdownTotal))}.
                </p>
              ) : null}
            </InvoiceBreakdown>
          </div>
        ) : null}
        {pdf.success && pdf.data ? (
          <a
            className="button button-secondary gas-pdf-link"
            href={pdf.data}
            target="_blank"
            rel="noreferrer"
          >
            Abrir PDF
          </a>
        ) : null}
      </article>
    </>
  );
}
