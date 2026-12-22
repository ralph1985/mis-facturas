import { describe, expect, it } from "vitest";
import {
  effectiveWaterBills,
  formatWaterUnitPrice,
  formatWaterVolume,
} from "./water-bill";

describe("facturas de agua", () => {
  it("cuenta la sustitutiva una sola vez y excluye anulaciones y anticipos", () => {
    const bills = [
      { kind: "NORMAL", euros: 23.52, volume: 6 },
      { kind: "CANCELLED", euros: 25.12, volume: 7 },
      { kind: "REVERSAL", euros: -25.12, volume: 7 },
      { kind: "REPLACEMENT", euros: 24.11, volume: 7 },
      { kind: "ADVANCE", euros: 50.31, volume: 0 },
    ] as const;

    expect(effectiveWaterBills(bills)).toEqual([bills[0], bills[3]]);
  });

  it("muestra el consumo de agua en metros cúbicos", () => {
    expect(formatWaterVolume(7.25)).toBe("7,25 m³");
    expect(formatWaterVolume(null)).toBe("—");
    expect(formatWaterUnitPrice(24, 8)).toBe("3,00 €/m³");
  });
});
