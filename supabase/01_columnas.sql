-- PASO 1 · Añade el autor a cada receta.
-- Se puede ejecutar en cualquier momento: no rompe la web actual.
-- Supabase → SQL Editor → pegar → Run.

alter table public."Recetas"
  add column if not exists user_id uuid default auth.uid() references auth.users (id) on delete set null,
  add column if not exists autor_nombre text;

create index if not exists recetas_user_id_idx on public."Recetas" (user_id);
