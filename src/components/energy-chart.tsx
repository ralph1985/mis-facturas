"use client";

import { useId, useState } from "react";
import {
  AnimatePresence,
  domMax,
  LayoutGroup,
  LazyMotion,
  MotionConfig,
  useReducedMotion,
} from "motion/react";
import * as m from "motion/react-m";
import { formatEUR, formatKwh } from "@/lib/electricity-format";
import { monthNames } from "@/lib/energy-period";

type Month = { amount: number; consumption: number } | null;
const supplies = [
  { key: "electricity", label: "Electricidad" },
  { key: "gas", label: "Gas" },
  { key: "water", label: "Agua" },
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
  water,
  year,
}: {
  electricity: Month[];
  gas: Month[];
  water: Month[];
  year: number;
}) {
  const monthId = useId();
  const reducedMotion = useReducedMotion();
  const transition = {
    duration: reducedMotion ? 0 : 0.2,
    ease: "easeOut" as const,
  };
  const [metric, setMetric] = useState<"amount" | "consumption">("amount");
  const values = { electricity, gas, water };
  const lastBilled = monthNames.findLastIndex((_, index) =>
    supplies.some(({ key }) => values[key][index] !== null),
  );
  const [selected, setSelected] = useState(Math.max(lastBilled, 0));
  const isAmount = metric === "amount";
  const series = isAmount
    ? supplies
    : supplies.filter(({ key }) => key !== "water");
  const format = isAmount ? formatEUR : formatKwh;
  const unit = isAmount ? "€" : "kWh";

  const stacks = monthNames.map((name, month) => {
    let positive = 0;
    let negative = 0;
    const bars = series.flatMap(({ key }) => {
      const value = values[key][month]?.[metric] ?? 0;
      if (!value) return [];
      const offset = value > 0 ? positive : negative + value;
      if (value > 0) positive += value;
      else negative += value;
      return [{ key, offset, height: Math.abs(value) }];
    });
    return { name, bars, positive, negative };
  });
  const top = stackLimit(
    Math.max(0, ...stacks.map(({ positive }) => positive)),
  );
  const bottom = stackLimit(
    Math.max(0, ...stacks.map(({ negative }) => -negative)),
  );
  const range = top + bottom || 1;
  const baseline = bottom / range;
  const ticks = [...new Set([top || (bottom ? 0 : 1), top / 2, 0, -bottom])];

  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user" transition={transition}>
        <section className="card ledger-chart" aria-labelledby="energy-trend">
          <div className="ledger-panel-heading">
            <h2 id="energy-trend">Facturación mensual</h2>
            <LayoutGroup id={monthId}>
              <div
                className="chart-switch"
                role="group"
                aria-label="Unidad del gráfico"
              >
                {(
                  [
                    ["amount", "Euros"],
                    ["consumption", "kWh"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={metric === value}
                    onClick={() => setMetric(value)}
                  >
                    {metric === value ? (
                      <m.span
                        className="chart-switch-indicator"
                        layoutId={
                          reducedMotion ? undefined : "metric-indicator"
                        }
                        initial={false}
                        aria-hidden="true"
                      />
                    ) : null}
                    {label}
                  </button>
                ))}
              </div>
            </LayoutGroup>
          </div>
          <p className="ledger-caption">Por mes de emisión en {year}</p>
          <div className="energy-plot">
            <div className="plot-body">
              {ticks.map((tick) => (
                <div
                  className="plot-tick"
                  aria-hidden="true"
                  key={tick}
                  style={{ bottom: `${((tick + bottom) / range) * 100}%` }}
                >
                  <span>{units.format(tick)}</span>
                </div>
              ))}
              <div
                className="plot-bars"
                role="radiogroup"
                aria-label="Mes del gráfico"
              >
                {stacks.map((month, index) => (
                  <div className="plot-month" key={month.name}>
                    {index === selected ? (
                      <m.div
                        className="plot-month-highlight"
                        layoutId={
                          reducedMotion
                            ? undefined
                            : `${monthId}-month-highlight`
                        }
                        initial={false}
                      />
                    ) : null}
                    <AnimatePresence initial={false}>
                      {month.bars.map(({ key, offset, height }) => (
                        <m.div
                          className={`plot-bar supply-${key}`}
                          key={key}
                          layout={!reducedMotion}
                          initial={reducedMotion ? false : { opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          style={{
                            bottom: `${(baseline + offset / range) * 100}%`,
                            height: `${(height / range) * 100}%`,
                          }}
                        />
                      ))}
                    </AnimatePresence>
                    <input
                      className="plot-month-target"
                      id={`${monthId}-plot-${index}`}
                      name={`${monthId}-plot`}
                      type="radio"
                      aria-label={month.name}
                      checked={index === selected}
                      onChange={() => setSelected(index)}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="plot-labels" aria-hidden="true">
              {monthNames.map((month, index) => (
                <label
                  className={index === selected ? "is-selected" : undefined}
                  htmlFor={`${monthId}-plot-${index}`}
                  key={month}
                >
                  {month.slice(0, 3)}
                </label>
              ))}
            </div>
          </div>
          <div className="chart-readout">
            <div className="chart-month-select">
              <label htmlFor={monthId}>Mes</label>
              <select
                id={monthId}
                value={selected}
                onChange={(event) =>
                  setSelected(Number(event.currentTarget.value))
                }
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
      </MotionConfig>
    </LazyMotion>
  );
}
