"use client";

import type { ReactNode } from "react";

export function Card({ title, aside, children, className = "", i = 0, id }: {
  id?: string;
  title?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  i?: number;
}) {
  return (
    <section id={id} className={`card enter min-w-0 p-4 sm:p-5 ${className}`} style={{ ["--i" as string]: i }}>
      {(title || aside) && (
        <header className="mb-3 flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:mb-4">
          {/* Si no cabe, el control de la derecha baja a otra línea en vez de cortar el título */}
          {title && <h2 className="max-w-full truncate text-[13px] font-medium text-muted">{title}</h2>}
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}

export function Segmented<T extends string>({ options, value, onChange, label }: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div className="seg" role="group" aria-label={label}>
      <span
        aria-hidden
        className="seg-indicator"
        style={{ width: `calc((100% - 6px) / ${options.length})`, transform: `translateX(${idx * 100}%)` }}
      />
      {options.map((o) => (
        <button key={o.value} type="button" className="seg-btn" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Número que se re-anima suavemente cuando cambia su valor. */
export function Num({ value, children, className = "" }: { value: string | number; children?: ReactNode; className?: string }) {
  return (
    <span key={String(value)} className={`num-tick tabular-nums ${className}`}>
      {children ?? value}
    </span>
  );
}

export function Stat({ label, value, sub, children }: { label: string; value: ReactNode; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-[12px] font-medium text-muted">{label}</div>
      <div className="mt-1 text-2xl font-semibold tracking-tight sm:text-[28px]">{value}</div>
      {sub && <div className="mt-0.5 text-[12px] text-muted">{sub}</div>}
      {children}
    </div>
  );
}
