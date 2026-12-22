"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import {
  gasCostLabels,
  gasRateLabels,
  gasReadingLabels,
  type GasFormLine,
} from "@/lib/gas-bill";

const fields = [
  {
    name: "provider",
    label: "Comercializadora",
    type: "text",
    required: true,
    maxLength: 255,
  },
  {
    name: "invoiceNumber",
    label: "Número de factura",
    type: "text",
    required: true,
    maxLength: 255,
  },
  {
    name: "issueDate",
    label: "Fecha de emisión",
    type: "date",
    required: true,
  },
  {
    name: "totalAmount",
    label: "Importe total (€)",
    type: "number",
    step: "0.01",
    required: true,
  },
  {
    name: "consumptionKwh",
    label: "Consumo facturado (kWh)",
    type: "number",
    step: "0.001",
    required: true,
  },
  {
    name: "volumeM3",
    label: "Volumen medido (m³)",
    type: "number",
    step: "0.001",
  },
  { name: "periodStart", label: "Inicio del periodo", type: "date" },
  { name: "periodEnd", label: "Fin del periodo", type: "date" },
  { name: "paymentDate", label: "Fecha de cargo", type: "date" },
  { name: "cups", label: "CUPS", type: "text", maxLength: 22 },
  { name: "pdfUrl", label: "Enlace al PDF", type: "url", maxLength: 2048 },
] as const;

const additionalFields = [
  { name: "tariff", label: "Tarifa", type: "text" },
  { name: "accessTariff", label: "Peaje de acceso", type: "text" },
  {
    name: "periodDays",
    label: "Días facturados",
    type: "number",
    min: "1",
    max: "9999",
  },
  {
    name: "conversionFactor",
    label: "Factor de conversión (kWh/m³)",
    type: "number",
    step: "0.000001",
  },
  {
    name: "previousReadingM3",
    label: "Lectura anterior (m³)",
    type: "number",
    step: "0.001",
  },
  {
    name: "previousReadingDate",
    label: "Fecha de lectura anterior",
    type: "date",
  },
  {
    name: "currentReadingM3",
    label: "Lectura actual (m³)",
    type: "number",
    step: "0.001",
  },
  {
    name: "currentReadingDate",
    label: "Fecha de lectura actual",
    type: "date",
  },
] as const;

const readingFields = [
  { name: "previousReadingType", label: "Tipo de lectura anterior" },
  { name: "currentReadingType", label: "Tipo de lectura actual" },
] as const;

const lineFields = [
  { name: "periodStart", label: "Inicio del tramo", type: "date" },
  { name: "periodEnd", label: "Fin del tramo", type: "date" },
  {
    name: "quantity",
    label: "Cantidad o base del IVA",
    type: "number",
    step: "0.001",
  },
  {
    name: "unitPrice",
    label: "Precio unitario o tipo de IVA",
    type: "number",
    step: "0.000001",
  },
] as const;

const lineSelects = [
  { name: "category", label: "Categoría", options: gasCostLabels },
  { name: "rateUnit", label: "Unidad del precio", options: gasRateLabels },
] as const;

export type GasFormFields = Partial<
  Record<
    (
      typeof fields | typeof additionalFields | typeof readingFields
    )[number]["name"],
    string
  >
>;

export function GasBillForm({
  action,
  backHref,
  initial = {},
  initialLines = [],
}: {
  action: (previousError: string, formData: FormData) => Promise<string>;
  backHref: string;
  initial?: GasFormFields;
  initialLines?: GasFormLine[];
}) {
  const [values, setValues] = useState(initial);
  const [lines, setLines] = useState(
    initialLines.map((line, key) => ({ ...line, key })),
  );
  const nextKey = useRef(initialLines.length);
  const [error, submit, pending] = useActionState(action, "");

  function setLine(key: number, patch: GasFormLine) {
    setLines((current) =>
      current.map((line) => (line.key === key ? { ...line, ...patch } : line)),
    );
  }

  return (
    <form className="card form-card" action={submit}>
      <fieldset className="form-section" disabled={pending}>
        <legend>Datos de la factura</legend>
        <div className="form-grid">
          {fields.map(({ name, label, ...input }) => (
            <div
              className={name === "pdfUrl" ? "field span-2" : "field"}
              key={name}
            >
              <label htmlFor={name}>{label}</label>
              <input
                {...input}
                id={name}
                name={name}
                value={values[name] ?? ""}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setValues((current) => ({ ...current, [name]: value }));
                }}
              />
            </div>
          ))}
        </div>
      </fieldset>
      <fieldset className="form-section" disabled={pending}>
        <legend>Tarifa y lecturas</legend>
        <div className="form-grid">
          {additionalFields.map(({ name, label, ...input }) => (
            <div className="field" key={name}>
              <label htmlFor={name}>{label}</label>
              <input
                {...input}
                id={name}
                name={name}
                value={values[name] ?? ""}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setValues((current) => ({ ...current, [name]: value }));
                }}
              />
            </div>
          ))}
          {readingFields.map(({ name, label }) => (
            <div className="field" key={name}>
              <label htmlFor={name}>{label}</label>
              <select
                id={name}
                name={name}
                value={values[name] ?? ""}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setValues((current) => ({ ...current, [name]: value }));
                }}
              >
                <option value="">Sin indicar</option>
                {Object.entries(gasReadingLabels).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </fieldset>
      <fieldset className="form-section" disabled={pending}>
        <legend>Desglose de costes</legend>
        {lines.map(({ key, ...line }, index) => (
          <div className="gas-cost-input" key={key}>
            <div className="cost-line">
              <div className="field">
                <label htmlFor={`concept-${key}`}>Concepto {index + 1}</label>
                <input
                  id={`concept-${key}`}
                  name="line-description"
                  maxLength={255}
                  value={line.description ?? ""}
                  onChange={(event) =>
                    setLine(key, { description: event.currentTarget.value })
                  }
                />
              </div>
              <div className="field">
                <label htmlFor={`amount-${key}`}>Importe (€)</label>
                <input
                  id={`amount-${key}`}
                  name="line-amount"
                  type="number"
                  step="0.01"
                  value={line.amount ?? ""}
                  onChange={(event) =>
                    setLine(key, { amount: event.currentTarget.value })
                  }
                />
              </div>
              <button
                type="button"
                className="button button-secondary"
                aria-label={`Quitar concepto ${index + 1}`}
                onClick={() =>
                  setLines((current) =>
                    current.filter((line) => line.key !== key),
                  )
                }
              >
                Quitar
              </button>
            </div>
            <details>
              <summary>Tramo y precio del concepto {index + 1}</summary>
              <div className="form-grid">
                {lineSelects.map(({ name, label, options }) => (
                  <div className="field" key={name}>
                    <label htmlFor={`line-${name}-${key}`}>{label}</label>
                    <select
                      id={`line-${name}-${key}`}
                      name={`line-${name}`}
                      value={line[name] ?? ""}
                      onChange={(event) =>
                        setLine(key, { [name]: event.currentTarget.value })
                      }
                    >
                      <option value="">Sin indicar</option>
                      {Object.entries(options).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
                {lineFields.map(({ name, label, ...input }) => (
                  <div className="field" key={name}>
                    <label htmlFor={`line-${name}-${key}`}>{label}</label>
                    <input
                      {...input}
                      id={`line-${name}-${key}`}
                      name={`line-${name}`}
                      value={line[name] ?? ""}
                      onChange={(event) =>
                        setLine(key, { [name]: event.currentTarget.value })
                      }
                    />
                  </div>
                ))}
              </div>
            </details>
          </div>
        ))}
        <button
          type="button"
          className="button button-secondary"
          disabled={lines.length >= 30}
          onClick={() => {
            const key = nextKey.current++;
            setLines((current) => [
              ...current,
              { key, description: "", amount: "" },
            ]);
          }}
        >
          Añadir concepto
        </button>
      </fieldset>
      <div className="form-footer">
        {error ? (
          <p className="action-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="form-actions">
          <Link className="button button-secondary" href={backHref}>
            Cancelar
          </Link>
          <button
            type="submit"
            className="button button-primary"
            disabled={pending}
          >
            {pending ? "Guardando…" : "Guardar factura"}
          </button>
        </div>
      </div>
    </form>
  );
}
