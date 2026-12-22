type EnergyInvoice = {
  issueDate: Date;
  totalAmount: number;
  consumptionKwh?: number;
  consumptionM3?: number | null;
};

type EnergyTotals = {
  cents: number;
  wattHours: number;
  litres: number;
  count: number;
};

export type EnergyMonth = EnergyTotals | null;

export const monthNames = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
] as const;

export function monthlyEnergy(
  invoices: readonly EnergyInvoice[],
  year: number,
): EnergyMonth[] {
  const months = Array<EnergyMonth>(12).fill(null);

  for (const invoice of invoices) {
    if (invoice.issueDate.getUTCFullYear() !== year) continue;
    const index = invoice.issueDate.getUTCMonth();
    const month = (months[index] ??= {
      cents: 0,
      wattHours: 0,
      litres: 0,
      count: 0,
    });
    month.cents += Math.round(invoice.totalAmount * 100);
    month.wattHours += Math.round((invoice.consumptionKwh ?? 0) * 1000);
    month.litres += Math.round((invoice.consumptionM3 ?? 0) * 1000);
    month.count++;
  }

  return months;
}

export function sumEnergy(months: readonly EnergyMonth[]): EnergyTotals {
  const total = { cents: 0, wattHours: 0, litres: 0, count: 0 };
  for (const month of months) {
    if (!month) continue;
    total.cents += month.cents;
    total.wattHours += month.wattHours;
    total.litres += month.litres;
    total.count += month.count;
  }
  return total;
}

export function compareBillingMonths(
  current: readonly EnergyMonth[],
  previous: readonly EnergyMonth[],
) {
  const indexes = current.flatMap((month, index) =>
    month && previous[index] ? [index] : [],
  );

  return {
    months: indexes.map((index) => monthNames[index]),
    current: sumEnergy(indexes.map((index) => current[index])),
    previous: sumEnergy(indexes.map((index) => previous[index])),
  };
}
