"use client";

import { useEffect, useState } from "react";

type Item = { id: string; label: string };

const ICONS: Record<string, React.ReactNode> = {
  resumen: <path d="M4 18a8 8 0 0 1 16 0M8 18a4 4 0 0 1 8 0" />,
  mapa: <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 0v14m6-12v14" />,
  participacion: <path d="M9 11V6a3 3 0 0 1 6 0v5M5 11h14l-1 9H6l-1-9Z" />,
  evolucion: <path d="M3 17l5-5 4 3 8-8M15 7h5v5" />,
  sondeos: <path d="M5 20V10m7 10V4m7 16v-7" />,
};

/** Barra inferior solo en móvil: navegación de pulgar, con safe-area para el home indicator. */
export default function BottomNav({ items, onGo }: { items: Item[]; onGo: (id: string) => void }) {
  const [active, setActive] = useState(items[0]?.id);

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter(Boolean) as HTMLElement[];
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [items]);

  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-[color-mix(in_oklab,var(--bg)_82%,transparent)] pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((it) => {
          const on = it.id === active;
          return (
            <li key={it.id}>
              <button
                type="button"
                onClick={() => {
                  setActive(it.id);
                  onGo(it.id);
                }}
                aria-current={on ? "true" : undefined}
                className={`tab-btn flex h-14 w-full flex-col items-center justify-center gap-1 text-[10px] font-medium tracking-tight ${on ? "text-fg" : "text-subtle"}`}
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth={on ? 2.2 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {ICONS[it.id]}
                </svg>
                {it.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
