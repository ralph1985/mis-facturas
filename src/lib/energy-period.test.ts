import { describe, expect, it } from "vitest";
import {
  compareBillingMonths,
  monthlyEnergy,
  sumEnergy,
} from "./energy-period";

function invoice(date: string, totalAmount: number, consumptionKwh: number) {
  return { issueDate: new Date(date), totalAmount, consumptionKwh };
}

describe("facturación mensual", () => {
  it("distingue meses sin facturas de saldos netos de cero", () => {
    const months = monthlyEnergy(
      [
        invoice("2026-03-01", 46.38, 112),
        invoice("2026-03-10", -46.38, -112),
        invoice("2025-03-01", 1, 1),
      ],
      2026,
    );
    expect(months[0]).toBeNull();
    expect(months[2]).toEqual({ cents: 0, wattHours: 0, litres: 0, count: 2 });
    expect(sumEnergy(months)).toEqual({
      cents: 0,
      wattHours: 0,
      litres: 0,
      count: 2,
    });
  });

  it("compara solo meses de emisión presentes en ambos años", () => {
    const invoices = [
      invoice("2026-10-10", 60, 145),
      invoice("2026-01-03", 15.1, 20.25),
      invoice("2026-03-02", 75.1, 121),
      invoice("2025-01-02", 10.02, 12.125),
      invoice("2025-10-10", 50, 100),
      invoice("2025-12-01", 120, 310),
    ];
    expect(
      compareBillingMonths(
        monthlyEnergy(invoices, 2026),
        monthlyEnergy(invoices, 2025),
      ),
    ).toEqual({
      months: ["Enero", "Octubre"],
      current: { cents: 7510, wattHours: 165250, litres: 0, count: 2 },
      previous: { cents: 6002, wattHours: 112125, litres: 0, count: 2 },
    });
  });
  it("mantiene los metros cúbicos fuera de los kWh", () => {
    const months = monthlyEnergy(
      [
        {
          issueDate: new Date("2026-03-01"),
          totalAmount: 25,
          consumptionM3: 7.25,
        },
      ],
      2026,
    );
    expect(sumEnergy(months)).toEqual({
      cents: 2500,
      wattHours: 0,
      litres: 7250,
      count: 1,
    });
  });
});
