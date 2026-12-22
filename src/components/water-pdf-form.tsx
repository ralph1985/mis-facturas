"use client";

import { useActionState, useState } from "react";

export function WaterPdfForm({
  action,
  initial,
}: {
  action: (previousError: string, formData: FormData) => Promise<string>;
  initial: string;
}) {
  const [error, submit, pending] = useActionState(action, "");
  const [url, setUrl] = useState(initial);

  return (
    <form className="water-pdf-form" action={submit}>
      <div className="field">
        <label htmlFor="water-pdf-url">Enlace al PDF</label>
        <input
          id="water-pdf-url"
          name="pdfUrl"
          type="url"
          maxLength={2048}
          value={url}
          onChange={(event) => setUrl(event.currentTarget.value)}
        />
      </div>
      <button className="button button-secondary" disabled={pending}>
        {pending ? "Guardando…" : "Guardar enlace"}
      </button>
      {error ? (
        <p className="action-error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
