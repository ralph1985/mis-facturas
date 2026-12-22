import { formatEUR } from "./electricity-format";

export const effectiveWaterKinds = ["NORMAL", "REPLACEMENT"] as const;

export const waterKindLabels = {
  NORMAL: "Vigente",
  REPLACEMENT: "Sustitutiva",
  CANCELLED: "Anulada",
  REVERSAL: "Anulación",
  ADVANCE: "Anticipo",
} as const;

export const waterCostLabels = {
  ADDUCTION: "Aducción",
  DISTRIBUTION: "Distribución",
  SEWERAGE: "Alcantarillado",
  TREATMENT: "Depuración",
  SURCHARGE: "Cuota suplementaria",
} as const;

const volumeFormatter = new Intl.NumberFormat("es-ES", {
  maximumFractionDigits: 3,
});

export function formatWaterVolume(value: number | null | undefined): string {
  return value == null ? "—" : `${volumeFormatter.format(value)} m³`;
}

export function formatWaterUnitPrice(amount: number, volume: number): string {
  return volume > 0 ? `${formatEUR(amount / volume)}/m³` : "—";
}

export function maskWaterContract(contract: string): string {
  return `•••• ${contract.slice(-4)}`;
}

export function effectiveWaterBills<
  T extends { kind: keyof typeof waterKindLabels },
>(bills: readonly T[]): T[] {
  return bills.filter(
    ({ kind }) => kind === "NORMAL" || kind === "REPLACEMENT",
  );
}
