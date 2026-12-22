import type { ReactNode } from "react";

export function InvoiceBreakdown({
  title,
  open,
  children,
}: {
  title: string;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <details className="invoice-breakdown" open={open}>
      <summary>
        <h2>{title}</h2>
      </summary>
      <div className="invoice-breakdown-body">{children}</div>
    </details>
  );
}
