import { GasBillForm } from "@/components/gas-bill-form";
import { requireSession } from "@/lib/require-session";
import { saveGasBill } from "../actions";

export default async function NewGasBillPage() {
  await requireSession();
  return (
    <>
      <div className="page-heading">
        <h1>Nueva factura de gas</h1>
      </div>
      <GasBillForm action={saveGasBill.bind(null, null)} backHref="/gas" />
    </>
  );
}
