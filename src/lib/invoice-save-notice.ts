export type InvoiceSaveSearchParams = { guardado?: string | string[] };

const receiptPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function invoiceSavedHref(path: string) {
  return `${path}?guardado=${crypto.randomUUID()}`;
}

export function getInvoiceSaveReceipt({ guardado }: InvoiceSaveSearchParams) {
  return typeof guardado === "string" && receiptPattern.test(guardado)
    ? guardado
    : null;
}
