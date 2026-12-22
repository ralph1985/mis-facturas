export type InvoiceSaveSearchParams = { guardado?: string | string[] };

const receiptPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const editedPrefix = "editada-";

export function invoiceSavedHref(path: string, options?: { edited: boolean }) {
  const prefix = options?.edited ? editedPrefix : "";
  return `${path}?guardado=${prefix}${crypto.randomUUID()}`;
}

export function isEditedInvoiceReceipt(receipt: string) {
  return receipt.startsWith(editedPrefix);
}

export function getInvoiceSaveReceipt({ guardado }: InvoiceSaveSearchParams) {
  if (typeof guardado !== "string") return null;
  const id = isEditedInvoiceReceipt(guardado)
    ? guardado.slice(editedPrefix.length)
    : guardado;
  return receiptPattern.test(id) ? guardado : null;
}
