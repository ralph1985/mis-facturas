import { describe, expect, it } from "vitest";
import { pwa, pwaAppleWebApp, pwaViewport } from "./pwa-config";

describe("PWA configuration", () => {
  it("uses the product branding and safe private-app defaults", () => {
    expect(pwa).toEqual({
      name: "Mis Facturas",
      shortName: "Mis Facturas",
      description:
        "Consulta privada de tus facturas de electricidad, gas y agua.",
      startUrl: "/",
      scope: "/",
      themeColor: "#235d4c",
      backgroundColor: "#f7f4ed",
    });
  });

  it("defines mobile viewport and iOS standalone metadata", () => {
    expect(pwaViewport).toEqual({
      width: "device-width",
      initialScale: 1,
      themeColor: "#235d4c",
    });
    expect(pwaAppleWebApp).toEqual({
      capable: true,
      statusBarStyle: "default",
      title: "Mis Facturas",
    });
  });
});
