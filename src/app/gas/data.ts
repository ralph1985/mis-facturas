import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { requireSession } from "@/lib/require-session";

export async function loadGasBill(id: string) {
  await requireSession();
  const bill = await getDb().gasBill.findFirst({
    where: { id, home: { name: "Meco" } },
    include: { costLines: { orderBy: { position: "asc" } } },
  });
  if (!bill) notFound();
  return bill;
}

export async function loadGasBills() {
  await requireSession();
  const bills = await getDb().gasBill.findMany({
    where: { home: { name: "Meco" } },
    orderBy: [{ issueDate: "desc" }, { id: "desc" }],
    select: {
      id: true,
      issueDate: true,
      invoiceNumber: true,
      provider: true,
      totalAmount: true,
      consumptionKwh: true,
    },
  });
  return bills.map((bill) => ({
    ...bill,
    totalAmount: Number(bill.totalAmount),
    consumptionKwh: Number(bill.consumptionKwh),
  }));
}
