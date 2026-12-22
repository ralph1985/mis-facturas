"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { invoiceSavedHref } from "@/lib/invoice-save-notice";
import { getDb } from "@/lib/db";
import { parseGasBill, prepareGasBill } from "@/lib/gas-bill";
import { requireSession } from "@/lib/require-session";
import { Prisma } from "@/generated/prisma/client";

export async function saveGasBill(
  id: string | null,
  _previousError: string,
  formData: FormData,
): Promise<string> {
  await requireSession();
  const parsed = parseGasBill(formData);
  if (!parsed.success) {
    return (
      parsed.error.issues.find(({ path }) => path.length === 0)?.message ??
      "Revisa los importes, las fechas, el CUPS y las líneas del desglose."
    );
  }

  const { data, lines } = prepareGasBill(parsed.data);
  const db = getDb();

  let saved: { id: string };
  try {
    if (id) {
      saved = await db.gasBill.update({
        where: { id, home: { name: "Meco" } },
        data: { ...data, costLines: { deleteMany: {}, create: lines } },
        select: { id: true },
      });
    } else {
      const home = await db.home.findFirst({
        where: { name: "Meco" },
        select: { id: true },
      });
      if (!home) return "El hogar de Meco no está disponible.";
      saved = await db.gasBill.create({
        data: { ...data, homeId: home.id, costLines: { create: lines } },
        select: { id: true },
      });
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return "Esta factura ya está registrada.";
      if (error.code === "P2025") return "No se ha encontrado la factura.";
    }
    return "No se pudo guardar la factura de gas. Inténtalo de nuevo.";
  }

  revalidatePath("/gas");
  revalidatePath(`/gas/${saved.id}`);
  redirect(
    invoiceSavedHref(`/gas/${saved.id}`, { edited: id !== null }),
    "replace",
  );
}
