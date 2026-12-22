"use client";

import { useEffect, useState } from "react";
import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  useReducedMotion,
} from "motion/react";
import * as m from "motion/react-m";
import { isEditedInvoiceReceipt } from "@/lib/invoice-save-notice";
import { rememberEditedInvoice } from "./invoice-history-list";

export function InvoiceSavedStamp({ receipt }: { receipt: string }) {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let dismiss: number | undefined;
    const show = window.requestAnimationFrame(() => {
      const url = new URL(window.location.href);
      if (url.searchParams.get("guardado") !== receipt) return;
      if (isEditedInvoiceReceipt(receipt)) rememberEditedInvoice(url.pathname);
      url.searchParams.delete("guardado");
      window.history.replaceState(null, "", url);
      setVisible(true);
      dismiss = window.setTimeout(() => setVisible(false), 2200);
    });
    return () => {
      window.cancelAnimationFrame(show);
      window.clearTimeout(dismiss);
    };
  }, [receipt]);

  return (
    <div className="invoice-save-status" role="status" aria-atomic="true">
      <LazyMotion features={domAnimation} strict>
        <AnimatePresence>
          {visible ? (
            <m.span
              className="invoice-save-stamp"
              initial={
                reducedMotion ? false : { opacity: 0, scale: 1.16, rotate: -9 }
              }
              animate={
                reducedMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, rotate: -4 }
              }
              exit={
                reducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.97, rotate: -4 }
              }
              transition={{
                duration: reducedMotion ? 0 : 0.2,
                ease: "easeOut",
              }}
            >
              <span aria-hidden="true">✓</span> Guardado
            </m.span>
          ) : null}
        </AnimatePresence>
      </LazyMotion>
    </div>
  );
}
