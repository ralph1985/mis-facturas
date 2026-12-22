import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/require-session";
import { effectiveWaterKinds } from "@/lib/water-bill";

export async function loadWaterBills(effectiveOnly = false) {
  await requireSession();
  const bills = await getDb().waterBill.findMany({
    where: {
      home: { name: "Meco" },
      ...(effectiveOnly && { kind: { in: [...effectiveWaterKinds] } }),
    },
    orderBy: [{ issueDate: "desc" }, { id: "desc" }],
    select: {
      id: true,
      issueDate: true,
      invoiceNumber: true,
      provider: true,
      totalAmount: true,
      consumptionM3: true,
      kind: true,
    },
  });
  return bills.map((bill) => ({
    ...bill,
    totalAmount: Number(bill.totalAmount),
    consumptionM3: bill.consumptionM3?.toNumber() ?? null,
  }));
}

export async function loadWaterBill(id: string) {
  await requireSession();
  const bill = await getDb().waterBill.findFirst({
    where: { id, home: { name: "Meco" } },
    include: {
      lines: { orderBy: { position: "asc" } },
      original: { select: { id: true, invoiceNumber: true } },
      corrections: {
        select: { id: true, kind: true },
        orderBy: { issueDate: "asc" },
      },
    },
  });
  if (!bill) notFound();
  return bill;
}
