import Link from "next/link";
import { formatDate, formatEUR, formatKwh } from "@/lib/electricity-format";

export type InvoiceListItem = {
  href: string;
  provider: string;
  issueDate: Date;
  invoiceNumber?: string | null;
  totalAmount: number;
  consumptionKwh: number;
  supply?: "Electricidad" | "Gas";
  status?: "Anulada" | "Rectificativa";
};

export function InvoiceList({ invoices }: { invoices: InvoiceListItem[] }) {
  return (
    <ul className="invoice-list">
      {invoices.map((bill) => (
        <li key={bill.href}>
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
              <span className="invoice-meta">
                {formatKwh(bill.consumptionKwh)}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
