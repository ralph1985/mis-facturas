import { describe, expect, it } from "vitest";
import { gasLineKeys, parseGasBill, type GasFormLine } from "./gas-bill";

function gasForm(overrides: Record<string, string | undefined> = {}) {
  const values = {
    provider: " Comercializadora ",
    invoiceNumber: "g-123",
    issueDate: "2026-12-11",
    totalAmount: "42,10",
    consumptionKwh: "230.125",
    ...overrides,
  };
  const form = new FormData();
  for (const [name, value] of Object.entries(values)) {
    if (value !== undefined) form.set(name, value);
  }
  return form;
}

function addLine(form: FormData, line: GasFormLine) {
  for (const key of gasLineKeys) form.append(`line-${key}`, line[key] ?? "");
}

describe("formulario de gas", () => {
  it("conserva el consumo y acepta descuentos y fecha de cargo", () => {
    const form = gasForm({ paymentDate: "2026-12-18", volumeM3: "19.725" });
    addLine(form, { description: "Descuento", amount: "-4,20" });
    expect(parseGasBill(form)).toMatchObject({
      success: true,
      data: {
        provider: "Comercializadora",
        invoiceNumber: "G-123",
        totalAmount: "42.10",
        consumptionKwh: "230.125",
        volumeM3: "19.725",
        paymentDate: new Date("2026-12-18"),
        costLines: [{ description: "Descuento", amount: "-4.20" }],
      },
    });
  });

  it.each([
    { issueDate: "2026-02-31" },
    { periodStart: "2026-10-10", periodEnd: "2026-10-01" },
    { periodStart: "2026-10-10" },
    { consumptionKwh: "1.1234" },
    { totalAmount: "10000000000.00" },
    { pdfUrl: "file:///tmp/documento.pdf" },
  ])("rechaza datos que no se pueden guardar fielmente: %j", (overrides) => {
    expect(parseGasBill(gasForm(overrides)).success).toBe(false);
  });

  it("mantiene los tramos con el precio de seis decimales y las lecturas", () => {
    const form = gasForm({
      currentReadingM3: "19352",
      currentReadingType: "FACILITATED",
      conversionFactor: "10.495",
    });
    addLine(form, {
      description: "Consumo",
      amount: "8.02",
      category: "CONSUMPTION",
      periodStart: "2026-10-01",
      periodEnd: "2026-10-27",
      quantity: "159",
      unitPrice: "0.050428",
      rateUnit: "KWH",
    });
    expect(parseGasBill(form)).toMatchObject({
      success: true,
      data: {
        currentReadingM3: "19352",
        currentReadingType: "FACILITATED",
        conversionFactor: "10.495",
        costLines: [
          {
            periodStart: new Date("2026-10-01"),
            unitPrice: "0.050428",
            rateUnit: "KWH",
          },
        ],
      },
    });
  });

  it("rechaza un concepto sin importe", () => {
    const form = gasForm();
    addLine(form, { description: "Impuesto" });
    expect(parseGasBill(form).success).toBe(false);
  });
});
