"use client";

import { useId, useState } from "react";
import { formatEUR, formatKwh } from "@/lib/electricity-format";
import { monthNames } from "@/lib/energy-period";

type Month = { amount: number; consumption: number } | null;
const series = [
  { key: "electricity", label: "Electricidad" },
  { key: "gas", label: "Gas" },
] as const;
const units = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 3 });

function stackLimit(value: number): number {
  if (value <= 0) return 0;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const leading = value / magnitude;
  return ([1, 2, 2.5, 5, 10].find((step) => leading <= step) ?? 10) * magnitude;
}

export function EnergyChart({
  electricity,
  gas,
  year,
}: {
  electricity: Month[];
  gas: Month[];
  year: number;
}) {
  const monthId = useId();
  const [metric, setMetric] = useState<"amount" | "consumption">("amount");
  const values = { electricity, gas };
  const lastBilled = monthNames.findLastIndex(
    (_, index) => electricity[index] !== null || gas[index] !== null,
  );
  const [selected, setSelected] = useState(Math.max(lastBilled, 0));
  const isAmount = metric === "amount";
  const format = isAmount ? formatEUR : formatKwh;
  const unit = isAmount ? "€" : "kWh";

  const stacks = monthNames.map((name, month) => ({
    name,
    electricity: electricity[month]?.[metric] ?? 0,
    gas: gas[month]?.[metric] ?? 0,
  }));
  const top = stackLimit(
    Math.max(
      0,
      ...stacks.map(
        (month) => Math.max(0, month.electricity) + Math.max(0, month.gas),
      ),
    ),
  );
  const bottom = stackLimit(
    Math.max(
      0,
      ...stacks.map(
        (month) => Math.max(0, -month.electricity) + Math.max(0, -month.gas),
      ),
    ),
  );
  const range = top + bottom || 1;
  const baseline = bottom / range;
  const ticks = [...new Set([top || (bottom ? 0 : 1), top / 2, 0, -bottom])];

  return (
    <section className="card ledger-chart" aria-labelledby="energy-trend">
      <div className="ledger-panel-heading">
        <h2 id="energy-trend">Facturación mensual</h2>
        <div
          className="chart-switch"
          role="group"
          aria-label="Unidad del gráfico"
        >
          <button
            type="button"
            aria-pressed={isAmount}
            onClick={() => setMetric("amount")}
          >
            Euros
          </button>
          <button
            type="button"
            aria-pressed={!isAmount}
            onClick={() => setMetric("consumption")}
          >
            kWh
          </button>
        </div>
      </div>
      <p className="ledger-caption">Por mes de emisión en {year}</p>
      <div className="energy-plot" aria-hidden="true">
        <div className="plot-body">
          {ticks.map((tick) => (
            <div
              className="plot-tick"
              key={tick}
              style={{ bottom: `${((tick + bottom) / range) * 100}%` }}
            >
              <span>{units.format(tick)}</span>
            </div>
          ))}
          <div className="plot-bars">
            {stacks.map((month, index) => (
              <div
                className={
                  index === selected ? "plot-month is-selected" : "plot-month"
                }
                key={month.name}
              >
                {series.map(({ key }, seriesIndex) => {
                  const value = month[key];
                  if (!value) return null;
                  const previous = seriesIndex ? month.electricity : 0;
                  const offset =
                    value > 0
                      ? Math.max(0, previous)
                      : -Math.max(0, -previous) - Math.abs(value);
                  return (
                    <div
                      className={`plot-bar supply-${key}`}
                      key={key}
                      style={{
                        bottom: `${(baseline + offset / range) * 100}%`,
                        height: `${(Math.abs(value) / range) * 100}%`,
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="plot-labels">
          {monthNames.map((month) => (
            <span key={month}>{month.slice(0, 3)}</span>
          ))}
        </div>
      </div>
      <div className="chart-readout">
        <div className="chart-month-select">
          <label htmlFor={monthId}>Mes</label>
          <select
            id={monthId}
            value={selected}
            onChange={(event) => setSelected(Number(event.currentTarget.value))}
          >
            {monthNames.map((month, index) => (
              <option key={month} value={index}>
                {month}
              </option>
            ))}
          </select>
        </div>
        <dl aria-live="polite">
          {series.map(({ key, label }) => (
            <div className={`supply-${key}`} key={key}>
              <dt>
                <span className="supply-mark" aria-hidden="true" />
                {label}
              </dt>
              <dd>{format(values[key][selected]?.[metric])}</dd>
            </div>
          ))}
        </dl>
      </div>
      <details className="chart-data">
        <summary>Ver datos del gráfico</summary>
        <table className="month-ledger">
          <caption className="sr-only">
            Facturación mensual de {year} en {unit}
          </caption>
          <thead>
            <tr>
              <th scope="col">Mes</th>
              {series.map(({ key, label }) => (
                <th key={key} scope="col">
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {monthNames.map((name, index) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                {series.map(({ key }) => (
                  <td key={key}>{format(values[key][index]?.[metric])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
