"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

export function AnnualSummary({
  year,
  children,
}: {
  year: number;
  children: ReactNode;
}) {
  const section = useRef<HTMLElement>(null);
  const previousYear = useRef(year);

  useLayoutEffect(() => {
    if (previousYear.current === year) return;
    previousYear.current = year;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const figures = section.current?.querySelectorAll("[data-annual-figure]");
    const animations = Array.from(figures ?? [], (figure) =>
      figure.animate([{ opacity: 0.4 }, { opacity: 1 }], {
        duration: 220,
        easing: "ease-out",
      }),
    );

    return () => animations.forEach((animation) => animation.cancel());
  }, [year]);

  return (
    <section
      className="energy-summary"
      aria-label={`Resumen de ${year}`}
      ref={section}
    >
      {children}
    </section>
  );
}
