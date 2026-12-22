export function maskSupplyPointCups(cups: string | null | undefined): string {
  if (!cups?.trim()) return "—";
  const value = cups.trim();
  if (value.length <= 8) return "•".repeat(Math.max(4, value.length));
  return `${value.slice(0, 4)}${"•".repeat(value.length - 8)}${value.slice(-4)}`;
}

export function formatSupplyPointValue(
  value: string | null | undefined,
): string {
  return value?.trim() || "—";
}

export function formatContractedPower(value: unknown): string {
  if (value === null || value === undefined) return "—";
  const parsed = typeof value === "number" ? value : Number(String(value));
  return Number.isFinite(parsed)
    ? `${parsed.toLocaleString("es-ES", { maximumFractionDigits: 3 })} kW`
    : "—";
}

type GasSupplyInvoice = {
  id: string;
  cups: string | null;
  provider: string;
  tariff: string | null;
  accessTariff: string | null;
  issueDate: Date;
};

/** Invoices must be ordered from the newest to the oldest. */
export function groupGasSupplyPoints(invoices: GasSupplyInvoice[]) {
  const points = new Map<
    string,
    Omit<GasSupplyInvoice, "cups"> & { maskedCups: string }
  >();

  for (const { cups, ...invoice } of invoices) {
    const key = cups?.trim().toUpperCase();
    if (key && !points.has(key)) {
      points.set(key, { ...invoice, maskedCups: maskSupplyPointCups(key) });
    }
  }

  return [...points.values()];
}
