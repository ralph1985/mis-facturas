"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AnimatePresence,
  domMax,
  LazyMotion,
  MotionConfig,
  useReducedMotion,
} from "motion/react";
import * as m from "motion/react-m";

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

export function InvoiceHistoryList({
  rows,
}: {
  rows: { href: string; content: ReactNode }[];
}) {
  const list = useRef<HTMLUListElement>(null);
  const [announced, setAnnounced] = useState(false);
  const reducedMotion = useReducedMotion();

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
  }, [rows]);

  return (
    <>
      <LazyMotion features={domMax} strict>
        <MotionConfig
          reducedMotion="user"
          transition={{ duration: reducedMotion ? 0 : 0.2, ease: "easeOut" }}
        >
          <ul className="invoice-list" ref={list}>
            <AnimatePresence initial={false}>
              {rows.map(({ href, content }) => (
                <m.li
                  key={href}
                  layout={reducedMotion ? false : "position"}
                  initial={reducedMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  {content}
                </m.li>
              ))}
            </AnimatePresence>
          </ul>
        </MotionConfig>
      </LazyMotion>
      <span className="sr-only" role="status" aria-atomic="true">
        {announced ? "Factura recién editada resaltada en el listado." : ""}
      </span>
    </>
  );
}
