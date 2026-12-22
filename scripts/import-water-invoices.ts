import { readFile } from "node:fs/promises";
import { z } from "zod";
import dotenv from "dotenv";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  Prisma,
  PrismaClient,
  WaterBillKind,
  WaterCostCategory,
  WaterCostKind,
} from "../src/generated/prisma/client";
import { effectiveWaterBills } from "../src/lib/water-bill";

const sourceTable = "WaterBillPdf";
const decimal = (precision: number, scale: number) =>
  z
    .string()
    .regex(
      new RegExp(`^-?\\d{1,${precision - scale}}(?:\\.\\d{1,${scale}})?$`),
    );
const money = decimal(12, 2);
const volume = decimal(12, 3);
const date = z.iso.date().transform((value) => new Date(value));
const identifier = z.string().trim().min(1).max(255);
const line = z
  .object({
    category: z.enum(WaterCostCategory),
    kind: z.enum(WaterCostKind),
    periodStart: date,
    periodEnd: date,
    block: z.int().positive().optional(),
    quantityM3: volume.optional(),
    unitPrice: decimal(12, 6).optional(),
    formula: identifier.optional(),
    amount: money,
    vatRate: decimal(5, 2),
  })
  .refine(
    (value) =>
      value.periodStart <= value.periodEnd &&
      (value.kind === "USAGE"
        ? value.block !== undefined &&
          value.quantityM3 !== undefined &&
          value.unitPrice !== undefined &&
          value.formula === undefined
        : value.formula !== undefined &&
          value.block === undefined &&
          value.quantityM3 === undefined &&
          value.unitPrice === undefined),
  );

const input = z
  .array(
    z.object({
      invoice: z.object({
        provider: identifier,
        contractNumber: identifier,
        invoiceNumber: identifier,
        kind: z.enum(WaterBillKind),
        issueDate: date,
        paymentDate: date.nullable(),
        periodStart: date.optional(),
        periodEnd: date.optional(),
        consumptionM3: volume.optional(),
        previousReadingM3: volume.nullish(),
        currentReadingM3: volume.nullish(),
        readingMethod: identifier.nullish(),
        totalAmount: money,
        amountDue: money.nullable(),
        consumptionAmount: money.optional(),
        serviceAmount: money.optional(),
        surchargeAmount: money.optional(),
        vatAmount: money,
        creditAmount: money.nullish(),
        lines: z.array(line).max(100),
      }),
      originalInvoiceNumber: identifier.nullable(),
      source: z.object({
        sha256: z.string().regex(/^[a-f0-9]{64}$/),
        summaryPage: z.int().positive(),
        detailPage: z.int().positive(),
      }),
    }),
  )
  .min(1);

type Entry = z.output<typeof input>[number];

const invoiceKey = (
  invoice: Pick<
    Entry["invoice"],
    "provider" | "contractNumber" | "invoiceNumber"
  >,
) =>
  JSON.stringify([
    invoice.provider,
    invoice.contractNumber,
    invoice.invoiceNumber,
  ]);

function validate(entry: Entry, entries: Map<string, Entry>) {
  const { invoice, originalInvoiceNumber } = entry;
  const {
    kind,
    totalAmount,
    vatAmount,
    periodStart,
    periodEnd,
    consumptionM3,
    lines,
  } = invoice;

  if (kind === "ADVANCE") {
    if (
      periodStart ||
      periodEnd ||
      consumptionM3 !== undefined ||
      lines.length ||
      originalInvoiceNumber
    )
      throw new Error(
        "Un anticipo no tiene periodo, consumo ni factura original.",
      );
    return;
  }

  if (
    !periodStart ||
    !periodEnd ||
    periodStart > periodEnd ||
    consumptionM3 === undefined ||
    invoice.consumptionAmount === undefined ||
    invoice.serviceAmount === undefined ||
    invoice.surchargeAmount === undefined ||
    !lines.length
  ) {
    throw new Error("Faltan datos de consumo o desglose.");
  }

  const total = new Prisma.Decimal(totalAmount);
  const base = new Prisma.Decimal(invoice.consumptionAmount)
    .plus(invoice.serviceAmount)
    .plus(invoice.surchargeAmount);
  const lineTotal = lines.reduce(
    (sum, item) => sum.plus(item.amount),
    new Prisma.Decimal(0),
  );
  if (!base.equals(lineTotal) || !base.plus(vatAmount).equals(total))
    throw new Error("El desglose no cuadra con el importe facturado.");

  if (
    invoice.creditAmount != null &&
    (invoice.amountDue === null ||
      !total.minus(invoice.creditAmount).equals(invoice.amountDue))
  ) {
    throw new Error("El importe a favor no cuadra con el importe a pagar.");
  }

  if (kind === "REVERSAL" || kind === "REPLACEMENT") {
    const original = originalInvoiceNumber
      ? entries.get(
          invoiceKey({ ...invoice, invoiceNumber: originalInvoiceNumber }),
        )?.invoice
      : undefined;
    if (
      original?.kind !== "CANCELLED" ||
      original.periodStart?.getTime() !== periodStart.getTime() ||
      original.periodEnd?.getTime() !== periodEnd.getTime()
    ) {
      throw new Error("Falta la factura anulada del mismo periodo.");
    }
  } else if (originalInvoiceNumber) {
    throw new Error("Solo la anulación y su sustituta enlazan al original.");
  }
}

async function apply(entries: Entry[]) {
  dotenv.config({ path: ".env.local", quiet: true });
  dotenv.config({ quiet: true });
  if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL.");

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = new PrismaClient({ adapter: new PrismaPg(pool) });
  let inserted = 0;
  let existing = 0;
  try {
    await db.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext('mis-facturas-water-pdf-import'))::text`;
        const homes = await tx.home.findMany({
          where: { name: "Meco" },
          select: { id: true },
        });
        if (homes.length !== 1)
          throw new Error("El hogar de destino no es único.");
        const homeId = homes[0].id;
        const ids = new Map<string, string>();
        // Insert originals before documents that reference them.
        const ordered = [
          ...entries.filter((entry) => !entry.originalInvoiceNumber),
          ...entries.filter((entry) => entry.originalInvoiceNumber),
        ];
        for (const { invoice, originalInvoiceNumber, source } of ordered) {
          const { lines, ...fields } = invoice;
          const key = invoiceKey(invoice);
          const originalId = originalInvoiceNumber
            ? ids.get(
                invoiceKey({
                  ...invoice,
                  invoiceNumber: originalInvoiceNumber,
                }),
              )
            : null;
          if (originalInvoiceNumber && !originalId)
            throw new Error("No se pudo vincular la factura original.");
          const identity = {
            homeId,
            provider: invoice.provider,
            contractNumber: invoice.contractNumber,
            invoiceNumber: invoice.invoiceNumber,
          };
          const target = await tx.waterBill.findUnique({
            where: { homeId_provider_contractNumber_invoiceNumber: identity },
            select: { id: true, originalId: true, kind: true },
          });
          const sourceId = source.sha256;
          const record = await tx.importRecord.findUnique({
            where: { sourceTable_sourceId: { sourceTable, sourceId } },
          });

          if (target || record) {
            if (
              !target ||
              record?.targetId !== target.id ||
              target.originalId !== originalId ||
              target.kind !== invoice.kind
            )
              throw new Error(
                "Hay una factura o una traza existente que requiere conciliación.",
              );
            ids.set(key, target.id);
            existing++;
            continue;
          }

          const created = await tx.waterBill.create({
            data: {
              ...fields,
              homeId,
              originalId,
              pdfUrl: null,
              lines: {
                create: lines.map((item, position) => ({ ...item, position })),
              },
            },
            select: { id: true },
          });
          await tx.importRecord.create({
            data: {
              sourceTable,
              sourceId,
              targetId: created.id,
              payload: source,
            },
          });
          ids.set(key, created.id);
          inserted++;
        }
      },
      {
        timeout: 120_000,
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
    console.log(JSON.stringify({ inserted, existing }));
  } finally {
    await db.$disconnect();
    await pool.end();
  }
}

async function main() {
  const [path, mode, ...extra] = process.argv.slice(2);
  if (!path || (mode !== undefined && mode !== "--apply") || extra.length)
    throw new Error(
      "Uso: pnpm exec tsx scripts/import-water-invoices.ts <lote.json> [--apply]",
    );
  const entries = input.parse(JSON.parse(await readFile(path, "utf8")));
  const indexed = new Map(
    entries.map((entry) => [invoiceKey(entry.invoice), entry]),
  );
  if (
    indexed.size !== entries.length ||
    new Set(entries.map(({ source }) => source.sha256)).size !== entries.length
  )
    throw new Error("El lote contiene documentos duplicados.");
  for (const entry of entries) validate(entry, indexed);

  const active = effectiveWaterBills(entries.map(({ invoice }) => invoice));
  console.log(
    JSON.stringify({
      reviewed: entries.length,
      effective: active.length,
      lineCount: entries.reduce(
        (sum, { invoice }) => sum + invoice.lines.length,
        0,
      ),
      effectiveAmount: active
        .reduce(
          (sum, invoice) => sum.plus(invoice.totalAmount),
          new Prisma.Decimal(0),
        )
        .toFixed(2),
      consumptionM3: active
        .reduce(
          (sum, invoice) => sum.plus(invoice.consumptionM3 ?? 0),
          new Prisma.Decimal(0),
        )
        .toFixed(3),
    }),
  );
  if (mode === "--apply") await apply(entries);
}

main().catch((error: unknown) => {
  // Avoid printing invoice contents or connection information.
  if (error instanceof z.ZodError)
    console.error(
      "Datos inválidos en las columnas:",
      error.issues.map(({ path }) => path.join(".")).join(", "),
    );
  else if (error instanceof Prisma.PrismaClientKnownRequestError)
    console.error("Error de base de datos:", error.code);
  else
    console.error(
      "No se pudo importar el lote:",
      error instanceof Error
        ? error.message.split("\n")[0]
        : "error desconocido",
    );
  process.exitCode = 1;
});
