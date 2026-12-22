"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const storageKey = "mis-facturas:edited-invoice";
const highlightDuration = 2400;
const receiptLifetime = 10 * 60 * 1000;

export function rememberEditedInvoice(href: string) {
  try {
    sessionStorage.setItem(
      storageKey,
      JSON.stringify({ href, at: Date.now() }),
    );
  } catch {
    // Saving remains available when the browser blocks storage.
  }
}

function findEditedInvoice(list: HTMLUListElement) {
  try {
    const saved = sessionStorage.getItem(storageKey);
    if (!saved) return;
    const { href, at } = JSON.parse(saved);
    if (typeof at !== "number" || Date.now() - at > receiptLifetime) {
      sessionStorage.removeItem(storageKey);
      return;
    }

    const row = Array.from(list.querySelectorAll("a[href]")).find(
      (link) => link.getAttribute("href") === href,
    );
    if (row) sessionStorage.removeItem(storageKey);
    return row;
  } catch {
    return undefined;
  }
}

export function InvoiceHistoryList({ children }: { children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const [announced, setAnnounced] = useState(false);

  useEffect(() => {
    let row: Element | undefined;
    let dismiss: number | undefined;
    const show = window.requestAnimationFrame(() => {
      if (!list.current) return;
      row = findEditedInvoice(list.current);
      setAnnounced(Boolean(row));
      if (!row) return;

      row.setAttribute("data-recently-edited", "");
      row.scrollIntoView({ block: "nearest", behavior: "instant" });
      dismiss = window.setTimeout(() => {
        row?.removeAttribute("data-recently-edited");
        setAnnounced(false);
      }, highlightDuration);
    });

    return () => {
      window.cancelAnimationFrame(show);
      window.clearTimeout(dismiss);
      row?.removeAttribute("data-recently-edited");
    };
  }, [children]);

  return (
    <>
      <ul className="invoice-list" ref={list}>
        {children}
      </ul>
      <span className="sr-only" role="status" aria-atomic="true">
        {announced ? "Factura recién editada resaltada en el listado." : ""}
      </span>
    </>
  );
}
