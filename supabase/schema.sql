-- Tabla opcional para el gráfico de evolución (un registro por envío del Ministerio)
create table if not exists public.snapshots (
  election   text        not null,
  envio      integer     not null,
  fecha      timestamptz not null,
  escrutado  numeric     not null,
  seats      jsonb       not null,
  pct        jsonb       not null,
  created_at timestamptz not null default now(),
  primary key (election, envio)
);

-- Solo la service role (servidor de Vercel) lee y escribe.
alter table public.snapshots enable row level security;
