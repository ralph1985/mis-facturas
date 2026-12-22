import { describe, expect, it } from "vitest";
import {
  maskSupplyPointCups,
  formatSupplyPointValue,
  groupGasSupplyPoints,
} from "./supply-point";

describe("presentación de puntos de suministro", () => {
  it("enmascara el CUPS y conserva sus extremos", () => {
    expect(maskSupplyPointCups("ES1234567890123456AB")).toBe(
      "ES12••••••••••••56AB",
    );
  });

  it("muestra un guion largo cuando falta un dato", () => {
    expect(formatSupplyPointValue(null)).toBe("—");
    expect(formatSupplyPointValue("  ")).toBe("—");
  });

  it("muestra un punto por CUPS con los datos de la factura más reciente", () => {
    const newest = {
      id: "latest",
      cups: "ES1234567890123456AB",
      provider: "Proveedor actual",
      tariff: "TUR 2",
      accessTariff: "RL.2",
      issueDate: new Date("2026-11-09"),
    };
    const result = groupGasSupplyPoints([
      newest,
      {
        ...newest,
        id: "older",
        cups: " es1234567890123456ab ",
        tariff: "TUR 1",
      },
      { ...newest, id: "other", cups: "ES1234567890123456CD" },
      { ...newest, id: "absent", cups: null },
    ]);

    expect(result.map(({ id }) => id)).toEqual(["latest", "other"]);
    expect(result[0]).toMatchObject({
      tariff: "TUR 2",
      maskedCups: "ES12••••••••••••56AB",
    });
    expect(result[0]).not.toHaveProperty("cups");
  });
});
