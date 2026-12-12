-- PASO 4 · Administradores, suspensión de cuentas y medición de uso.
-- Se puede ejecutar antes de publicar la web: la versión anterior sigue funcionando.
-- Todo va en una transacción: si algo falla, no se aplica nada.

begin;

-- 1. Perfiles ---------------------------------------------------------------

create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null default '',
  rol text not null default 'membre' check (rol in ('membre', 'admin')),
  suspendido boolean not null default false,
  creado timestamptz not null default now()
);

alter table public.perfiles enable row level security;

create or replace function public.crear_perfil()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (id, nombre, creado)
  values (
    new.id,
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'nombre'), ''), split_part(new.email, '@', 1), ''), 80),
    new.created_at
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists crear_perfil_al_registrarse on auth.users;
create trigger crear_perfil_al_registrarse
  after insert on auth.users
  for each row execute function public.crear_perfil();

-- Cuentas que ya existían
insert into public.perfiles (id, nombre, creado)
select id,
       left(coalesce(nullif(trim(raw_user_meta_data ->> 'nombre'), ''), split_part(email, '@', 1), ''), 80),
       created_at
from auth.users
on conflict (id) do nothing;

-- Los dos administradores iniciales: daniel y Juju
update public.perfiles set rol = 'admin'
where id in ('eacf5ec8-e753-4fae-bd43-b354f3c3fc1d', 'a3d9d2bf-341e-4693-9cf4-b45007b94603');

do $$
begin
  if (select count(*) from public.perfiles where rol = 'admin') < 2 then
    raise exception 'No se encontraron las dos cuentas de administrador';
  end if;
end $$;

-- Funciones que usan las reglas de acceso
create or replace function public.es_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfiles
    where id = (select auth.uid()) and rol = 'admin' and not suspendido
  );
$$;

create or replace function public.puede_publicar()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.perfiles
    where id = (select auth.uid()) and not suspendido
  );
$$;

-- Cada cual lee su perfil. Nadie lo modifica directamente: solo las funciones admin_*.
drop policy if exists "Cada usuario lee su perfil" on public.perfiles;
create policy "Cada usuario lee su perfil"
  on public.perfiles for select
  to authenticated
  using (id = (select auth.uid()));

revoke all on public.perfiles from anon, authenticated;
grant select on public.perfiles to authenticated;

-- 2. Recetas: los admins pueden con todas, los suspendidos con ninguna --------

drop policy if exists "Usuarios crean sus recetas" on public."Recetas";
create policy "Usuarios crean sus recetas"
  on public."Recetas" for insert
  to authenticated
  with check ((select auth.uid()) = user_id and (select public.puede_publicar()));

drop policy if exists "Autor edita su receta" on public."Recetas";
drop policy if exists "Autor o admin edita" on public."Recetas";
create policy "Autor o admin edita"
  on public."Recetas" for update
  to authenticated
  using (((select auth.uid()) = user_id and (select public.puede_publicar())) or (select public.es_admin()))
  with check (((select auth.uid()) = user_id and (select public.puede_publicar())) or (select public.es_admin()));

drop policy if exists "Autor borra su receta" on public."Recetas";
drop policy if exists "Autor o admin borra" on public."Recetas";
create policy "Autor o admin borra"
  on public."Recetas" for delete
  to authenticated
  using (((select auth.uid()) = user_id and (select public.puede_publicar())) or (select public.es_admin()));

drop policy if exists "Usuarios suben fotos de recetas" on storage.objects;
create policy "Usuarios suben fotos de recetas"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'imagen_recetas' and (select public.puede_publicar()));

-- 3. Registro de acciones -----------------------------------------------------

create table if not exists public.registro (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  user_id uuid references auth.users (id) on delete set null,
  accion text not null,
  receta_id bigint,
  detalle text
);
create index if not exists registro_creado_idx on public.registro (creado desc);
alter table public.registro enable row level security;
revoke all on public.registro from anon, authenticated;

create or replace function public.registrar_cambio_receta()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  -- Sin usuario (por ejemplo, desde el SQL Editor) no se apunta nada
  if auth.uid() is not null then
    if tg_op = 'DELETE' then
      insert into public.registro (user_id, accion, receta_id, detalle)
      values (auth.uid(), 'recette_supprimee', old.id, old.nombre);
    elsif tg_op = 'INSERT' then
      insert into public.registro (user_id, accion, receta_id, detalle)
      values (auth.uid(), 'recette_creee', new.id, new.nombre);
    elsif old is distinct from new then
      insert into public.registro (user_id, accion, receta_id, detalle)
      values (auth.uid(), 'recette_modifiee', new.id, new.nombre);
    end if;
  end if;
  return null;
end $$;

drop trigger if exists registrar_cambio_receta on public."Recetas";
create trigger registrar_cambio_receta
  after insert or update or delete on public."Recetas"
  for each row execute function public.registrar_cambio_receta();

-- 4. Uso: contadores por día ----------------------------------------------------
-- Los visitantes sin cuenta se cuentan todos juntos, sin cookies ni identificadores.
-- Al ser contadores (no una fila por visita), la tabla crece poco.

create table if not exists public.uso_diario (
  dia date not null,
  tipo text not null check (tipo in ('visite', 'recette_vue', 'mode_cuisine')),
  receta_id bigint references public."Recetas" (id) on delete cascade,
  user_id uuid references auth.users (id) on delete cascade,
  n integer not null default 1
);
create unique index if not exists uso_diario_unico on public.uso_diario
  (dia, tipo, coalesce(receta_id, 0), coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index if not exists uso_diario_receta_idx on public.uso_diario (receta_id);
create index if not exists uso_diario_user_idx on public.uso_diario (user_id);
alter table public.uso_diario enable row level security;
revoke all on public.uso_diario from anon, authenticated;

create or replace function public.registrar_uso(p_tipo text, p_receta bigint default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_tipo is null or p_tipo not in ('visite', 'recette_vue', 'mode_cuisine') then return; end if;
  if p_tipo = 'visite' then
    p_receta := null;
  elsif not exists (select 1 from public."Recetas" where id = p_receta) then
    return;
  end if;

  insert into public.uso_diario as u (dia, tipo, receta_id, user_id)
  values ((now() at time zone 'Europe/Paris')::date, p_tipo, p_receta, auth.uid())
  on conflict (dia, tipo, coalesce(receta_id, 0), coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid))
  do update set n = u.n + 1;
end $$;

-- 5. Panel: solo administradores --------------------------------------------------

create or replace function public.exigir_admin()
returns void language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.es_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;
end $$;

create or replace function public.admin_resumen()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  hoy date := (now() at time zone 'Europe/Paris')::date;
begin
  perform public.exigir_admin();
  return jsonb_build_object(
    'usuarios', (select count(*) from public.perfiles),
    'usuarios_nuevos', (select count(*) from public.perfiles where creado >= now() - interval '30 days'),
    'activos_7', (select count(distinct user_id) from public.uso_diario where dia > hoy - 7),
    'activos_30', (select count(distinct user_id) from public.uso_diario where dia > hoy - 30),
    'recetas', (select count(*) from public."Recetas"),
    'visitas', (select coalesce(sum(n), 0) from public.uso_diario where tipo = 'visite' and dia > hoy - 30),
    'vistas', (select coalesce(sum(n), 0) from public.uso_diario where tipo = 'recette_vue' and dia > hoy - 30),
    'cocinas', (select coalesce(sum(n), 0) from public.uso_diario where tipo = 'mode_cuisine' and dia > hoy - 30),
    'bytes_fotos', (select coalesce(sum((metadata ->> 'size')::bigint), 0) from storage.objects),
    'bytes_base', pg_database_size(current_database()),
    'serie', (
      select jsonb_agg(jsonb_build_object('dia', d.dia, 'vistas', d.vistas, 'visitas', d.visitas) order by d.dia)
      from (
        select g::date as dia,
               coalesce(sum(u.n) filter (where u.tipo = 'recette_vue'), 0) as vistas,
               coalesce(sum(u.n) filter (where u.tipo = 'visite'), 0) as visitas
        from generate_series((hoy - 29)::timestamp, hoy::timestamp, interval '1 day') g
        left join public.uso_diario u on u.dia = g::date
        group by g
      ) d
    ),
    'top', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.vistas desc, t.id), '[]'::jsonb)
      from (
        select r.id, r.nombre,
               sum(u.n) filter (where u.tipo = 'recette_vue') as vistas,
               coalesce(sum(u.n) filter (where u.tipo = 'mode_cuisine'), 0) as cocinas
        from public.uso_diario u join public."Recetas" r on r.id = u.receta_id
        where u.dia > hoy - 30
        group by r.id, r.nombre
        having sum(u.n) filter (where u.tipo = 'recette_vue') > 0
        order by 3 desc, r.id
        limit 5
      ) t
    )
  );
end $$;

create or replace function public.admin_usuarios()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.exigir_admin();
  return (
    select coalesce(jsonb_agg(to_jsonb(t) order by t.creado desc), '[]'::jsonb)
    from (
      select p.id, p.nombre, a.email, p.rol, p.suspendido, p.creado,
             (select max(u.dia) from public.uso_diario u where u.user_id = p.id) as ultima_actividad,
             (select count(*) from public."Recetas" r where r.user_id = p.id) as recetas,
             (select coalesce(sum(u.n), 0) from public.uso_diario u
               where u.user_id = p.id and u.tipo = 'recette_vue'
                 and u.dia > (now() at time zone 'Europe/Paris')::date - 30) as vistas
      from public.perfiles p join auth.users a on a.id = p.id
      order by p.creado desc
      limit 200
    ) t
  );
end $$;

create or replace function public.admin_registro()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.exigir_admin();
  return (
    select coalesce(jsonb_agg(to_jsonb(t) order by t.id desc), '[]'::jsonb)
    from (
      select g.id, g.creado, g.accion, g.detalle, p.nombre as autor,
             (select r.id from public."Recetas" r where r.id = g.receta_id) as receta_id
      from public.registro g left join public.perfiles p on p.id = g.user_id
      order by g.id desc
      limit 30
    ) t
  );
end $$;

-- Nadie puede quitarse el rol ni suspenderse a sí mismo: así siempre queda un admin.
create or replace function public.admin_cambiar_usuario(p_id uuid, p_rol text, p_suspendido boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  antes public.perfiles;
begin
  -- El bloqueo evita que dos admins se quiten el rol mutuamente a la vez
  lock table public.perfiles in share row exclusive mode;
  perform public.exigir_admin();
  if p_id = auth.uid() then raise exception 'own account'; end if;

  select * into antes from public.perfiles where id = p_id;
  if not found then raise exception 'user not found'; end if;

  update public.perfiles set rol = p_rol, suspendido = p_suspendido where id = p_id;

  if antes.rol is distinct from p_rol then
    insert into public.registro (user_id, accion, detalle)
    values (auth.uid(), case p_rol when 'admin' then 'admin_ajoute' else 'admin_retire' end, antes.nombre);
  end if;
  if antes.suspendido is distinct from p_suspendido then
    insert into public.registro (user_id, accion, detalle)
    values (auth.uid(), case when p_suspendido then 'compte_suspendu' else 'compte_reactive' end, antes.nombre);
  end if;
end $$;

-- 6. Quién puede llamar a cada función ---------------------------------------------

revoke execute on function
  public.crear_perfil(), public.registrar_cambio_receta(), public.exigir_admin(),
  public.es_admin(), public.puede_publicar(), public.registrar_uso(text, bigint),
  public.admin_resumen(), public.admin_usuarios(), public.admin_registro(),
  public.admin_cambiar_usuario(uuid, text, boolean)
from public, anon, authenticated;

grant execute on function public.registrar_uso(text, bigint) to anon, authenticated;
grant execute on function
  public.es_admin(), public.puede_publicar(),
  public.admin_resumen(), public.admin_usuarios(), public.admin_registro(),
  public.admin_cambiar_usuario(uuid, text, boolean)
to authenticated;

commit;
