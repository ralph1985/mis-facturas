import type { Viewport } from "next";

export const pwa = {
  name: "Mis Facturas",
  shortName: "Mis Facturas",
  description: "Consulta privada de tus facturas de electricidad y gas.",
  startUrl: "/",
  scope: "/",
  themeColor: "#235d4c",
  backgroundColor: "#f7f4ed",
} as const;

export const pwaViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: pwa.themeColor,
};

export const pwaAppleWebApp = {
  capable: true,
  statusBarStyle: "default",
  title: pwa.shortName,
} as const;
