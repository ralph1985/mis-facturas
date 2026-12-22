import { AppShell } from "@/components/app-navigation";

export default function GasLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
