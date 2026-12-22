"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { invoiceSavedHref } from "@/lib/invoice-save-notice";
import { getDb } from "@/lib/db";
import { safeHttpUrl } from "@/lib/electricity-validation";
import { requireSession } from "@/lib/require-session";

export async function saveWaterPdf(
  id: string,
  _previousError: string,
  formData: FormData,
): Promise<string> {
  await requireSession();
  const link = safeHttpUrl.safeParse(formData.get("pdfUrl"));
  if (!link.success) return "Introduce un enlace HTTP o HTTPS válido.";

  const updated = await getDb().waterBill.updateMany({
    where: { id, home: { name: "Meco" } },
    data: { pdfUrl: link.data ?? null },
  });
  if (updated.count !== 1) return "No se ha encontrado la factura de agua.";

  revalidatePath(`/agua/${id}`);
  redirect(invoiceSavedHref(`/agua/${id}`, { edited: true }), "replace");
}
