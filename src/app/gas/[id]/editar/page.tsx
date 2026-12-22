import { GasBillForm } from "@/components/gas-bill-form";
import { saveGasBill } from "../../actions";
import { loadGasBill } from "../../data";

function dateInput(date: Date | null) {
  return date?.toISOString().slice(0, 10);
}

export default async function EditGasBillPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const bill = await loadGasBill((await params).id);
  return (
    <>
      <div className="page-heading">
        <h1>Editar factura de gas</h1>
      </div>
      <GasBillForm
        action={saveGasBill.bind(null, bill.id)}
        backHref={`/gas/${bill.id}`}
        initial={{
          provider: bill.provider,
          cups: bill.cups ?? undefined,
          invoiceNumber: bill.invoiceNumber,
          pdfUrl: bill.pdfUrl ?? undefined,
          issueDate: dateInput(bill.issueDate),
          paymentDate: dateInput(bill.paymentDate),
          periodStart: dateInput(bill.periodStart),
          periodEnd: dateInput(bill.periodEnd),
          totalAmount: bill.totalAmount.toString(),
          consumptionKwh: bill.consumptionKwh.toString(),
          volumeM3: bill.volumeM3?.toString(),
          tariff: bill.tariff ?? undefined,
          accessTariff: bill.accessTariff ?? undefined,
          periodDays: bill.periodDays?.toString(),
          conversionFactor: bill.conversionFactor?.toString(),
          previousReadingM3: bill.previousReadingM3?.toString(),
          previousReadingDate: dateInput(bill.previousReadingDate),
          previousReadingType: bill.previousReadingType ?? undefined,
          currentReadingM3: bill.currentReadingM3?.toString(),
          currentReadingDate: dateInput(bill.currentReadingDate),
          currentReadingType: bill.currentReadingType ?? undefined,
        }}
        initialLines={bill.costLines.map((line) => ({
          description: line.description,
          amount: line.amount.toString(),
          category: line.category ?? undefined,
          periodStart: dateInput(line.periodStart),
          periodEnd: dateInput(line.periodEnd),
          quantity: line.quantity?.toString(),
          unitPrice: line.unitPrice?.toString(),
          rateUnit: line.rateUnit ?? undefined,
        }))}
      />
    </>
  );
}
