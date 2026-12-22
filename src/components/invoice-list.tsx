import Link from "next/link";
import { formatDate, formatEUR, formatKwh } from "@/lib/electricity-format";
import { formatWaterVolume } from "@/lib/water-bill";
import { InvoiceHistoryList } from "./invoice-history-list";

export type InvoiceListItem = {
  href: string;
  provider: string;
  issueDate: Date;
  invoiceNumber?: string | null;
  totalAmount: number;
  consumptionKwh?: number;
  consumptionM3?: number | null;
  supply?: "Electricidad" | "Gas" | "Agua";
  status?:
    "Anulada" | "Rectificativa" | "Sustitutiva" | "Anulación" | "Anticipo";
};

export function InvoiceList({
  invoices,
  highlightEdited = false,
}: {
  invoices: InvoiceListItem[];
  highlightEdited?: boolean;
}) {
  const rows = invoices.map((bill) => ({
    href: bill.href,
    content: (
      <Link href={bill.href}>
        <span className="invoice-identity">
          <strong>{bill.provider || "Comercializadora sin indicar"}</strong>
          <span className="invoice-meta">
            {bill.supply ? `${bill.supply} · ` : ""}
            <time dateTime={bill.issueDate.toISOString().slice(0, 10)}>
              {formatDate(bill.issueDate)}
            </time>
          </span>
          <span className="invoice-meta">
            {bill.invoiceNumber ?? "Sin número"}
            {bill.status ? ` · ${bill.status}` : ""}
          </span>
        </span>
        <span className="invoice-figures">
          <strong>{formatEUR(bill.totalAmount)}</strong>
          {bill.consumptionM3 != null || bill.consumptionKwh != null ? (
            <span className="invoice-meta">
              {bill.consumptionM3 != null
                ? formatWaterVolume(bill.consumptionM3)
                : formatKwh(bill.consumptionKwh)}
            </span>
          ) : null}
        </span>
      </Link>
    ),
  }));

  return highlightEdited ? (
    <InvoiceHistoryList rows={rows} />
  ) : (
    <ul className="invoice-list">
      {rows.map(({ href, content }) => (
        <li key={href}>{content}</li>
      ))}
    </ul>
  );
}
