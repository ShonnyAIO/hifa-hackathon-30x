-- Hifa · Esquema PostgreSQL para Supabase / Neon (cuentas de usuario + búsqueda semántica).
-- Ejecutar en el SQL Editor de Supabase o Neon.

create extension if not exists vector;

-- 1. Cerebro completo por usuario (1 registro por cuenta).
create table if not exists public.brains (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.brains enable row level security;

create policy "Cada usuario lee su propio cerebro"
  on public.brains for select
  using (auth.uid() = user_id);

create policy "Cada usuario guarda su propio cerebro"
  on public.brains for insert
  with check (auth.uid() = user_id);

create policy "Cada usuario actualiza su propio cerebro"
  on public.brains for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Cada usuario borra su propio cerebro"
  on public.brains for delete
  using (auth.uid() = user_id);

-- 2. Índice opcional de embeddings con pgvector para búsqueda semántica a gran escala.
create table if not exists public.memory_embeddings (
  id text not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  memory_type text not null,
  content text not null,
  embedding vector(1536),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

alter table public.memory_embeddings enable row level security;

create policy "Cada usuario accede solo a sus embeddings"
  on public.memory_embeddings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists memory_embeddings_vec_idx
  on public.memory_embeddings using ivfflat (embedding vector_cosine_ops)
  with (lists = 50);
