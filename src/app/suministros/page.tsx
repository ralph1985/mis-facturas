import Link from "next/link";
import { AppShell } from "@/components/app-navigation";
import {
  formatContractedPower,
  formatSupplyPointValue,
  maskSupplyPointCups,
} from "@/lib/supply-point";
import { formatDate } from "@/lib/electricity-format";
import { loadSupplyData } from "@/app/electricity-page-data";

export const dynamic = "force-dynamic";

export default async function SuppliesPage() {
  const { homes, providers, points, gasPoints, waterPoints } =
    await loadSupplyData();
  const home = homes[0]?.name;

  return (
    <AppShell>
      <div className="page-heading">
        <h1>Suministros</h1>
      </div>
      <section className="supply-grid" aria-label="Puntos de suministro">
        {points.map((point) => (
          <article className="card supply-card" key={point.id}>
            <p className="eyebrow">{home}</p>
            <h2>Electricidad</h2>
            <dl className="supply-meta">
              <div>
                <dt>CUPS</dt>
                <dd>{maskSupplyPointCups(point.cups)}</dd>
              </div>
              <div>
                <dt>Distribuidora</dt>
                <dd>{formatSupplyPointValue(point.distributor)}</dd>
              </div>
              <div>
                <dt>Dirección</dt>
                <dd>
                  {formatSupplyPointValue(
                    [point.addressLine, point.postalCode, point.city]
                      .filter(Boolean)
                      .join(", "),
                  )}
                </dd>
              </div>
              <div>
                <dt>Potencia contratada</dt>
                <dd>
                  {formatContractedPower(point.contractedPowerP1)} ·{" "}
                  {formatContractedPower(point.contractedPowerP2)}
                </dd>
              </div>
            </dl>
          </article>
        ))}
        {gasPoints.map((point) => (
          <article className="card supply-card" key={`gas-${point.id}`}>
            <p className="eyebrow">{home}</p>
            <h2>Gas</h2>
            <dl className="supply-meta">
              <div>
                <dt>CUPS</dt>
                <dd>{point.maskedCups}</dd>
              </div>
              <div>
                <dt>Comercializadora</dt>
                <dd>{formatSupplyPointValue(point.provider)}</dd>
              </div>
              <div>
                <dt>Tarifa y peaje</dt>
                <dd>
                  {formatSupplyPointValue(
                    [point.tariff, point.accessTariff]
                      .filter(Boolean)
                      .join(" · "),
                  )}
                </dd>
              </div>
              <div>
                <dt>Última factura</dt>
                <dd>
                  <Link href={`/gas/${point.id}`} className="table-link">
                    {formatDate(point.issueDate)}
                  </Link>
                </dd>
              </div>
            </dl>
          </article>
        ))}
        {waterPoints.map((point) => (
          <article className="card supply-card" key={`water-${point.id}`}>
            <p className="eyebrow">{home}</p>
            <h2>Agua</h2>
            <dl className="supply-meta">
              <div>
                <dt>Contrato</dt>
                <dd>{point.maskedContract}</dd>
              </div>
              <div>
                <dt>Proveedor</dt>
                <dd>{point.provider}</dd>
              </div>
              <div>
                <dt>Última factura</dt>
                <dd>
                  <Link href={`/agua/${point.id}`} className="table-link">
                    {formatDate(point.issueDate)}
                  </Link>
                </dd>
              </div>
            </dl>
          </article>
        ))}
        {!points.length && !gasPoints.length && !waterPoints.length ? (
          <p className="card empty-state">No hay puntos de suministro.</p>
        ) : null}
      </section>
      <section
        className="settings-grid"
        style={{ marginTop: 20 }}
        aria-label="Información relacionada"
      >
        <article className="card settings-card">
          <h2>Hogares</h2>
          <p>{homes.map((item) => item.name).join(" · ") || "—"}</p>
        </article>
        <article className="card settings-card">
          <h2>Proveedores</h2>
          <p>{providers.join(" · ") || "—"}</p>
        </article>
      </section>
    </AppShell>
  );
}
