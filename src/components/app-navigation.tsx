"use client";

import Image from "next/image";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Resumen" },
  { href: "/facturas", label: "Electricidad" },
  { href: "/gas", label: "Gas" },
  { href: "/agua", label: "Agua" },
  { href: "/suministros", label: "Suministros" },
] as const;

function TabPending({ label }: { label: string }) {
  const { pending } = useLinkStatus();

  return (
    <>
      <span
        className="nav-progress"
        data-pending={pending}
        aria-hidden="true"
      />
      <span className="sr-only" role="status" aria-atomic="true">
        {pending ? `Cargando ${label}` : ""}
      </span>
    </>
  );
}

export function AppNavigation() {
  const pathname = usePathname();

  return (
    <header className="app-nav">
      <div className="app-nav-inner">
        <Link href="/" className="brand" aria-label="Mis Facturas, inicio">
          <Image
            src="/icon.svg"
            alt=""
            aria-hidden="true"
            className="brand-logo"
            width={34}
            height={34}
          />
          <span>Mis Facturas</span>
        </Link>
        <nav className="nav-links" aria-label="Navegación principal">
          {links.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`nav-link${active ? " active" : ""}`}
                aria-current={active ? "page" : undefined}
                aria-label={link.label}
              >
                {link.label}
                {!active && <TabPending label={link.label} />}
              </Link>
            );
          })}
        </nav>
        <div className="nav-actions">
          <Link href="/ajustes" className="nav-settings">
            Ajustes
          </Link>
          <a href="/logout" className="button button-secondary">
            Salir
          </a>
        </div>
      </div>
    </header>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isTab = links.some(({ href }) => href !== "/" && href === pathname);

  return (
    <div className="app-shell">
      <AppNavigation />
      <main className={isTab ? "app-content app-tab-content" : "app-content"}>
        {children}
      </main>
    </div>
  );
}
