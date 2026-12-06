-- PASO 2 · Reglas de acceso (Row Level Security).
-- Ejecutar SOLO cuando la nueva versión de la web (con usuarios) ya esté publicada:
-- a partir de aquí, sin iniciar sesión no se puede crear, editar ni borrar.
--
--   · Todo el mundo puede VER las recetas.
--   · Solo usuarios con sesión pueden CREAR, y la receta queda a su nombre.
--   · Solo el autor puede EDITAR o BORRAR su receta.
--   · Solo usuarios con sesión pueden SUBIR fotos.

-- Recetas -----------------------------------------------------------------

alter table public."Recetas" enable row level security;

-- Quita las reglas anteriores (alguna podía dejar editar a cualquiera)
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'Recetas' loop
    execute format('drop policy %I on public."Recetas"', p.policyname);
  end loop;
end $$;

create policy "Todos pueden ver recetas"
  on public."Recetas" for select
  to anon, authenticated
  using (true);

create policy "Usuarios crean sus recetas"
  on public."Recetas" for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "Autor edita su receta"
  on public."Recetas" for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Autor borra su receta"
  on public."Recetas" for delete
  to authenticated
  using (auth.uid() = user_id);

-- Fotos (bucket imagen_recetas) ------------------------------------------
-- El bucket sigue siendo público para VER fotos; solo cambia quién puede subir.

-- Las reglas antiguas ("Give anon users access to JPG images in folder 1s8q485_…")
-- dejaban a cualquiera subir, cambiar y BORRAR fotos sin iniciar sesión.
do $$
declare p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and (
        policyname like 'Give anon users access to JPG images in folder 1s8q485%'
        or (coalesce(qual, '') || coalesce(with_check, '')) like '%imagen_recetas%'
      )
  loop
    execute format('drop policy %I on storage.objects', p.policyname);
  end loop;
end $$;

create policy "Usuarios suben fotos de recetas"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'imagen_recetas');
