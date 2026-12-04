-- =====================================================
--  KRSH · Versión 2.0.16 · Solicitudes de amistad
--  Copia TODO este archivo, pégalo en Supabase > SQL Editor y presiona "Run".
--  Se puede correr más de una vez sin problema.
--  Necesita que antes hayas corrido supabase-amigos.sql (versión 2.0.15).
--
--  Qué hace:
--   1. Agregar a alguien (por nombre, enlace o QR) ahora manda una SOLICITUD.
--   2. La otra persona la acepta o la rechaza. Si las dos se mandan solicitud,
--      quedan como amigos en ese momento.
--   3. Guarda quién aceptó para mostrarlo en Avisos.
--   Los amigos que ya tenían de la 2.0.15 se quedan como amigos.
-- =====================================================

create table if not exists public.solicitudes_amigo (
  de           uuid not null references auth.users(id) on delete cascade,
  para         uuid not null references auth.users(id) on delete cascade,
  estado       text not null default 'pendiente' check (estado in ('pendiente', 'aceptada', 'rechazada')),
  created_at   timestamptz not null default now(),
  respondida_at timestamptz,
  primary key (de, para),
  check (de <> para)
);
alter table public.solicitudes_amigo enable row level security;   -- solo se usa con las funciones de abajo

create or replace function public.krsh_son_amigos(x uuid, y uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.amistades where a = least(x, y) and b = greatest(x, y));
$$;
revoke all on function public.krsh_son_amigos(uuid, uuid) from public, anon, authenticated;

-- ---------- 1. Agregar = mandar solicitud (o aceptar si la otra persona ya te mandó) ----------
drop function if exists public.agregar_amigo(text, uuid);
create or replace function public.agregar_amigo(p_codigo text default null, p_id uuid default null)
returns table (id uuid, nombre text, personaje jsonb, estado text)
language plpgsql
security definer
set search_path = public
as $$
declare
  yo uuid := auth.uid();
  otro uuid;
  st text;
begin
  if yo is null then raise exception 'Inicia sesión'; end if;
  if p_codigo is not null then
    select c.user_id into otro from public.codigos_amigo c where c.codigo = upper(trim(p_codigo));
  else
    select u.id into otro from auth.users u where u.id = p_id;
  end if;
  if otro is null then raise exception 'Ese enlace ya no es válido'; end if;
  if otro = yo then raise exception 'Ese es tu propio enlace'; end if;

  perform pg_advisory_xact_lock(hashtext(least(yo, otro)::text || greatest(yo, otro)::text));
  if public.krsh_son_amigos(yo, otro) then
    st := 'amigos';
  elsif exists (select 1 from public.solicitudes_amigo s where s.de = otro and s.para = yo and s.estado = 'pendiente') then
    -- Ya te había mandado solicitud: al agregarla tú también, quedan como amigos
    insert into public.amistades (a, b) values (least(yo, otro), greatest(yo, otro)) on conflict do nothing;
    update public.solicitudes_amigo s set estado = 'aceptada', respondida_at = now() where s.de = otro and s.para = yo;
    st := 'amigos';
  else
    insert into public.solicitudes_amigo (de, para) values (yo, otro)
    on conflict (de, para) do update
      set estado = 'pendiente', created_at = now(), respondida_at = null
      where public.solicitudes_amigo.estado <> 'pendiente';
    st := 'enviada';
  end if;
  return query
    select u.id, u.raw_user_meta_data->>'nombre', u.raw_user_meta_data->'personaje', st
    from auth.users u where u.id = otro;
end;
$$;
revoke all on function public.agregar_amigo(text, uuid) from public, anon;
grant execute on function public.agregar_amigo(text, uuid) to authenticated;

-- ---------- 2. Aceptar o rechazar una solicitud que te mandaron ----------
create or replace function public.responder_solicitud(p_de uuid, p_aceptar boolean)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  yo uuid := auth.uid();
begin
  if yo is null then raise exception 'Inicia sesión'; end if;
  if not exists (select 1 from public.solicitudes_amigo where de = p_de and para = yo and estado = 'pendiente') then
    raise exception 'Esa solicitud ya no está pendiente';
  end if;
  update public.solicitudes_amigo
     set estado = case when p_aceptar then 'aceptada' else 'rechazada' end, respondida_at = now()
   where de = p_de and para = yo;
  if p_aceptar then
    insert into public.amistades (a, b) values (least(yo, p_de), greatest(yo, p_de)) on conflict do nothing;
    -- Si tú también le habías mandado una, queda contestada
    update public.solicitudes_amigo set estado = 'aceptada', respondida_at = now()
     where de = yo and para = p_de and estado = 'pendiente';
    return 'amigos';
  end if;
  return 'rechazada';
end;
$$;
revoke all on function public.responder_solicitud(uuid, boolean) from public, anon;
grant execute on function public.responder_solicitud(uuid, boolean) to authenticated;

-- ---------- 3. Cancelar una solicitud que tú mandaste ----------
create or replace function public.cancelar_solicitud(p_para uuid)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.solicitudes_amigo
  where auth.uid() is not null and de = auth.uid() and para = p_para and estado in ('pendiente', 'rechazada');
$$;
revoke all on function public.cancelar_solicitud(uuid) from public, anon;
grant execute on function public.cancelar_solicitud(uuid) to authenticated;

-- ---------- 4. Mis solicitudes (para Amigos y para Avisos) ----------
-- tipo: 'recibida' (te la mandaron) o 'enviada' (tú la mandaste)
-- No se le avisa a quien mandó la solicitud cuando se la rechazan: solo ve "Solicitud enviada".
create or replace function public.mis_solicitudes()
returns table (id uuid, nombre text, personaje jsonb, tipo text, estado text, fecha timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select u.id, u.raw_user_meta_data->>'nombre', u.raw_user_meta_data->'personaje',
         case when s.para = auth.uid() then 'recibida' else 'enviada' end,
         case when s.de = auth.uid() and s.estado = 'rechazada' then 'pendiente' else s.estado end,
         coalesce(s.respondida_at, s.created_at)
  from public.solicitudes_amigo s
  join auth.users u on u.id = case when s.para = auth.uid() then s.de else s.para end
  where auth.uid() is not null
    and auth.uid() in (s.de, s.para)
    and (s.estado = 'pendiente' or coalesce(s.respondida_at, s.created_at) > now() - interval '60 days')
    and not (s.para = auth.uid() and s.estado = 'rechazada')
  order by 6 desc
  limit 100;
$$;
revoke all on function public.mis_solicitudes() from public, anon;
grant execute on function public.mis_solicitudes() to authenticated;

-- ---------- 5. Sugerencias: no sugerir a quien ya le mandaste o te mandó solicitud ----------
create or replace function public.sugerencias_amigos()
returns table (id uuid, nombre text, personaje jsonb, por text)
language sql
stable
security definer
set search_path = public
as $$
  with mios as (select m.id from public.mis_amigos() m),
  pend as (
    select case when s.de = auth.uid() then s.para else s.de end as id
    from public.solicitudes_amigo s
    where auth.uid() in (s.de, s.para) and s.estado = 'pendiente'
  ),
  fof as (
    select case when x.a = m.id then x.b else x.a end as id, m.id as via
    from mios m join public.amistades x on m.id in (x.a, x.b)
    union all
    select unnest(r.invitados), m.id from mios m join public.reservas r on r.user_id = m.id and r.estado <> 'cancelada'
  )
  select u.id, u.raw_user_meta_data->>'nombre', u.raw_user_meta_data->'personaje',
         min(v.raw_user_meta_data->>'nombre')
  from fof f
  join auth.users u on u.id = f.id
  join auth.users v on v.id = f.via
  where auth.uid() is not null
    and f.id <> auth.uid()
    and f.id not in (select id from mios)
    and f.id not in (select id from pend)
    and coalesce(u.raw_user_meta_data->>'nombre', '') <> ''
  group by u.id
  order by count(*) desc, u.raw_user_meta_data->>'nombre'
  limit 10;
$$;
revoke all on function public.sugerencias_amigos() from public, anon;
grant execute on function public.sugerencias_amigos() to authenticated;
