import { z } from "zod";
import { normalizeElectricityText } from "./electricity";
import { safeHttpUrl } from "./electricity-validation";

export const gasCostLabels = {
  FIXED: "Término fijo",
  CONSUMPTION: "Consumo",
  HYDROCARBON_TAX: "Impuesto de hidrocarburos",
  METER: "Alquiler de contador",
  VAT: "IVA",
  OTHER: "Otros conceptos",
} as const;

export const gasRateLabels = {
  DAY: "€/día",
  KWH: "€/kWh",
  PERCENT: "%",
} as const;

export const gasReadingLabels = {
  REAL: "Real",
  FACILITATED: "Facilitada",
  ESTIMATED: "Estimada",
} as const;

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (value) => (value === null || value === "" ? undefined : value),
    schema.optional(),
  );

const date = z.iso.date().transform((value) => new Date(value));

function decimal(scale: number) {
  return z
    .string()
    .trim()
    .regex(new RegExp(`^-?\\d{1,${12 - scale}}(?:[.,]\\d{1,${scale}})?$`))
    .transform((value) => value.replace(",", "."));
}

function validPeriod({
  periodStart,
  periodEnd,
}: {
  periodStart?: Date;
  periodEnd?: Date;
}) {
  return (
    Boolean(periodStart) === Boolean(periodEnd) &&
    (!periodStart || !periodEnd || periodStart <= periodEnd)
  );
}

const costLineSchema = z
  .object({
    description: z.string().trim().min(1).max(255),
    amount: decimal(2),
    category: optional(
      z.enum([
        "FIXED",
        "CONSUMPTION",
        "HYDROCARBON_TAX",
        "METER",
        "VAT",
        "OTHER",
      ]),
    ),
    periodStart: optional(date),
    periodEnd: optional(date),
    quantity: optional(decimal(3)),
    unitPrice: optional(decimal(6)),
    rateUnit: optional(z.enum(["DAY", "KWH", "PERCENT"])),
  })
  .refine(validPeriod, "Introduce las dos fechas del tramo en orden.")
  .refine(
    ({ quantity, unitPrice, rateUnit }) =>
      (!quantity && !unitPrice && !rateUnit) ||
      Boolean(quantity && unitPrice && rateUnit),
    "Introduce la cantidad, el precio y la unidad del tramo.",
  );

const readingType = optional(z.enum(["REAL", "FACILITATED", "ESTIMATED"]));

export const gasBillSchema = z
  .object({
    provider: z.string().trim().min(1).max(255),
    invoiceNumber: z.string().trim().min(1).max(255).toUpperCase(),
    cups: optional(
      z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^ES[A-Z0-9]{18}(?:[A-Z0-9]{2})?$/),
    ),
    issueDate: date,
    paymentDate: optional(date),
    periodStart: optional(date),
    periodEnd: optional(date),
    periodDays: optional(
      z
        .string()
        .regex(/^[1-9]\d{0,3}$/)
        .transform(Number),
    ),
    totalAmount: decimal(2),
    consumptionKwh: decimal(3),
    volumeM3: optional(decimal(3)),
    tariff: optional(z.string().trim().min(1).max(255)),
    accessTariff: optional(z.string().trim().min(1).max(255)),
    conversionFactor: optional(decimal(6).refine((value) => Number(value) > 0)),
    previousReadingM3: optional(decimal(3)),
    previousReadingDate: optional(date),
    previousReadingType: readingType,
    currentReadingM3: optional(decimal(3)),
    currentReadingDate: optional(date),
    currentReadingType: readingType,
    pdfUrl: safeHttpUrl,
    costLines: z.array(costLineSchema).max(30),
  })
  .refine(validPeriod, "Introduce las dos fechas del periodo en orden.");

export const gasLineKeys = [
  "description",
  "amount",
  "category",
  "periodStart",
  "periodEnd",
  "quantity",
  "unitPrice",
  "rateUnit",
] as const;
export type GasFormLine = Partial<Record<(typeof gasLineKeys)[number], string>>;

export function parseGasBill(formData: FormData) {
  const values = gasLineKeys.map((key) => ({
    key,
    inputs: formData.getAll(`line-${key}`),
  }));
  const size = values[0].inputs.length;
  const costLines = values.every(({ inputs }) => inputs.length === size)
    ? Array.from({ length: size }, (_, index) =>
        Object.fromEntries(
          values.map(({ key, inputs }) => [key, inputs[index]]),
        ),
      ).filter((line) =>
        Object.values(line).some(
          (value) => typeof value !== "string" || value.trim() !== "",
        ),
      )
    : undefined;

  return gasBillSchema.safeParse({
    ...Object.fromEntries(formData),
    costLines,
  });
}

export function prepareGasBill({
  costLines,
  ...bill
}: z.output<typeof gasBillSchema>) {
  return {
    data: {
      ...bill,
      providerKey: normalizeElectricityText(bill.provider).replace(/\s+/g, " "),
      cups: bill.cups ?? null,
      paymentDate: bill.paymentDate ?? null,
      periodStart: bill.periodStart ?? null,
      periodEnd: bill.periodEnd ?? null,
      periodDays: bill.periodDays ?? null,
      volumeM3: bill.volumeM3 ?? null,
      tariff: bill.tariff ?? null,
      accessTariff: bill.accessTariff ?? null,
      conversionFactor: bill.conversionFactor ?? null,
      previousReadingM3: bill.previousReadingM3 ?? null,
      previousReadingDate: bill.previousReadingDate ?? null,
      previousReadingType: bill.previousReadingType ?? null,
      currentReadingM3: bill.currentReadingM3 ?? null,
      currentReadingDate: bill.currentReadingDate ?? null,
      currentReadingType: bill.currentReadingType ?? null,
      pdfUrl: bill.pdfUrl ?? null,
    },
    lines: costLines.map((line, position) => ({ ...line, position })),
  };
}
