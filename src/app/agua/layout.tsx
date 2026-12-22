import { AppShell } from "@/components/app-navigation";

export default function WaterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
