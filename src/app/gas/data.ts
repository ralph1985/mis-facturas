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
