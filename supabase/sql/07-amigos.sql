-- =====================================================
--  KRSH · Versión 2.0.15 · Amigos, tienda, objetos rotos y límite de extras
--  Copia TODO este archivo, pégalo en Supabase > SQL Editor y presiona "Run".
--  Se puede correr más de una vez sin problema.
--
--  Qué hace:
--   1. Guarda a qué amigos (personas registradas) invitaste en cada reserva.
--   2. Busca personas registradas por nombre (solo devuelve nombre y personaje).
--   3. Lista tus amigos: con quién has venido y cuántas veces.
--   4. Agregar amigos con tu enlace o tu QR, buscarlos por nombre y ver sugerencias.
--   5. Límite de extras y recompensas: máximo 1 de cada uno en paquetes de
--      4 personas o más, y máximo 6 en los demás.
--   6. Tienda del personaje: comprar con monedas peinados, gorros, armas y más.
--   7. Objetos rotos: el cliente anota qué rompió y recepción lo confirma.
-- =====================================================

-- ---------- 1. Amigos invitados en cada reserva ----------
alter table public.reservas add column if not exists invitados uuid[] not null default '{}';

-- ---------- Límites (corre antes que los demás revisores de la reserva) ----------
create or replace function public.a_limitar_reserva()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  mp     int;
  lim    int;
  limpio jsonb;
  e      jsonb;
  q      int;
  esPersona boolean;
begin
  select max_personas into mp from public.paquetes where id = new.paquete_id;
  lim := case when coalesce(mp, 1) >= 4 then 1 else 6 end;

  -- Extras
  limpio := '[]'::jsonb;
  if new.extras is not null and jsonb_typeof(new.extras) = 'array' then
    for e in select * from jsonb_array_elements(new.extras) loop
      select coalesce(x.personas, 0) > 0 into esPersona from public.extras x where x.id = (e->>'id')::bigint;
      q := greatest(0, least(case when coalesce(esPersona, false) then 6 else lim end, coalesce((e->>'cantidad')::int, 0)));
      continue when q = 0;
      limpio := limpio || jsonb_build_array(jsonb_set(e, '{cantidad}', to_jsonb(q)));
    end loop;
  end if;
  new.extras := limpio;

  -- Recompensas (canjes con monedas)
  limpio := '[]'::jsonb;
  if new.canjes is not null and jsonb_typeof(new.canjes) = 'array' then
    for e in select * from jsonb_array_elements(new.canjes) loop
      q := greatest(0, least(lim, coalesce((e->>'cantidad')::int, 0)));
      continue when q = 0;
      limpio := limpio || jsonb_build_array(jsonb_set(e, '{cantidad}', to_jsonb(q)));
    end loop;
  end if;
  new.canjes := limpio;

  -- Amigos: solo cuentas que existen, sin repetir, sin ti mismo, máximo 12
  new.invitados := coalesce((
    select array_agg(distinct u.id)
    from unnest(coalesce(new.invitados, '{}')) as i(id)
    join auth.users u on u.id = i.id
    where u.id is distinct from new.user_id
  ), '{}');
  if array_length(new.invitados, 1) > 12 then
    new.invitados := new.invitados[1:12];
  end if;
  return new;
end;
$$;
drop trigger if exists a_limitar_reserva on public.reservas;
create trigger a_limitar_reserva
  before insert on public.reservas
  for each row execute function public.a_limitar_reserva();

-- ---------- 2. Buscar personas registradas por nombre ----------
create or replace function public.buscar_personas(q text)
returns table (id uuid, nombre text, personaje jsonb)
language sql
stable
security definer
set search_path = public
as $$
  select u.id, u.raw_user_meta_data->>'nombre', u.raw_user_meta_data->'personaje'
  from auth.users u
  where auth.uid() is not null
    and char_length(trim(q)) >= 2
    and u.id <> auth.uid()
    and coalesce(u.raw_user_meta_data->>'nombre', '') <> ''
    and (u.raw_user_meta_data->>'nombre' ilike trim(q) || '%'
      or u.raw_user_meta_data->>'nombre' ilike '% ' || trim(q) || '%')
  order by u.raw_user_meta_data->>'nombre'
  limit 6;
$$;
revoke all on function public.buscar_personas(text) from public, anon;
grant execute on function public.buscar_personas(text) to authenticated;

-- ---------- 3. Amistades (por enlace, QR, búsqueda o sugerencias) ----------
create table if not exists public.amistades (
  a uuid not null references auth.users(id) on delete cascade,
  b uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a < b)
);
alter table public.amistades enable row level security;   -- solo se usa con las funciones de abajo

-- Código personal para el enlace y el QR (ej. krsh.mx/app.html?amigo=K7P2QX9M)
create table if not exists public.codigos_amigo (
  user_id uuid primary key references auth.users(id) on delete cascade,
  codigo text not null unique
);
alter table public.codigos_amigo enable row level security;

create or replace function public.mi_codigo_amigo()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  c text;
  letras text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  select codigo into c from public.codigos_amigo where user_id = auth.uid();
  if c is not null then return c; end if;
  loop
    c := '';
    for i in 1..8 loop
      c := c || substr(letras, 1 + floor(random() * length(letras))::int, 1);
    end loop;
    begin
      insert into public.codigos_amigo (user_id, codigo) values (auth.uid(), c);
      return c;
    exception when unique_violation then
      select codigo into c from public.codigos_amigo where user_id = auth.uid();
      if c is not null then return c; end if;
    end;
  end loop;
end;
$$;
revoke all on function public.mi_codigo_amigo() from public, anon;
grant execute on function public.mi_codigo_amigo() to authenticated;

-- Agregar por código (enlace / QR) o por id (buscar por nombre / sugerencias)
create or replace function public.agregar_amigo(p_codigo text default null, p_id uuid default null)
returns table (id uuid, nombre text, personaje jsonb, nuevo boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  otro uuid;
  n int;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  if p_codigo is not null then
    select c.user_id into otro from public.codigos_amigo c where c.codigo = upper(trim(p_codigo));
  else
    select u.id into otro from auth.users u where u.id = p_id;
  end if;
  if otro is null then raise exception 'Ese enlace ya no es válido'; end if;
  if otro = auth.uid() then raise exception 'Ese es tu propio enlace'; end if;
  insert into public.amistades (a, b) values (least(auth.uid(), otro), greatest(auth.uid(), otro))
  on conflict do nothing;
  get diagnostics n = row_count;
  return query
    select u.id, u.raw_user_meta_data->>'nombre', u.raw_user_meta_data->'personaje', n > 0
    from auth.users u where u.id = otro;
end;
$$;
revoke all on function public.agregar_amigo(text, uuid) from public, anon;
grant execute on function public.agregar_amigo(text, uuid) to authenticated;

create or replace function public.quitar_amigo(p_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  delete from public.amistades
  where auth.uid() is not null
    and a = least(auth.uid(), p_id) and b = greatest(auth.uid(), p_id);
$$;
revoke all on function public.quitar_amigo(uuid) from public, anon;
grant execute on function public.quitar_amigo(uuid) to authenticated;

-- ---------- 4. Mis amigos (agregados + con quién has venido) ----------
create or replace function public.mis_amigos()
returns table (id uuid, nombre text, personaje jsonb, veces bigint, ultima date)
language sql
stable
security definer
set search_path = public
as $$
  with juntos as (
    select unnest(r.invitados) as amigo, r.fecha
    from public.reservas r
    where r.user_id = auth.uid() and r.estado <> 'cancelada'
    union all
    select r.user_id, r.fecha
    from public.reservas r
    where auth.uid() = any(r.invitados) and r.estado <> 'cancelada' and r.user_id is not null
  ),
  todos as (
    select amigo as id from juntos
    union
    select case when a = auth.uid() then b else a end from public.amistades where auth.uid() in (a, b)
  )
  select u.id, u.raw_user_meta_data->>'nombre', u.raw_user_meta_data->'personaje',
         count(j.fecha), max(j.fecha)
  from todos t
  join auth.users u on u.id = t.id
  left join juntos j on j.amigo = t.id
  where auth.uid() is not null and u.id <> auth.uid()
  group by u.id
  order by count(j.fecha) desc, max(j.fecha) desc nulls last, u.raw_user_meta_data->>'nombre';
$$;
revoke all on function public.mis_amigos() from public, anon;
grant execute on function public.mis_amigos() to authenticated;

-- ---------- 5. Sugerencias: amigos de tus amigos ----------
create or replace function public.sugerencias_amigos()
returns table (id uuid, nombre text, personaje jsonb, por text)
language sql
stable
security definer
set search_path = public
as $$
  with mios as (select m.id from public.mis_amigos() m),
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
    and coalesce(u.raw_user_meta_data->>'nombre', '') <> ''
  group by u.id
  order by count(*) desc, u.raw_user_meta_data->>'nombre'
  limit 10;
$$;
revoke all on function public.sugerencias_amigos() from public, anon;
grant execute on function public.sugerencias_amigos() to authenticated;

-- ---------- 6. Tienda del personaje: comprar cosas bloqueadas con monedas ----------
-- (También se desbloquean gratis al subir de nivel; eso lo revisa la app.)
-- Los precios están también en sitio/personaje.js (TIENDA). Si cambias uno, cambia los dos.
alter table public.monedas_movimientos add column if not exists articulo text;
create unique index if not exists monedas_un_articulo
  on public.monedas_movimientos(user_id, articulo) where tipo = 'tienda';

create or replace function public.comprar_articulo(p_articulo text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  yo uuid := auth.uid();
  v_nombre text;
  v_precio int;
  saldo int;
begin
  if yo is null then raise exception 'Inicia sesión'; end if;
  select t.nombre, t.precio into v_nombre, v_precio
  from (values
      ('pelo:fleco', 'Fleco', 40),
      ('pelo:picos', 'Picos', 40),
      ('pelo:calvo', 'Calvo', 40),
      ('pelo:afro', 'Afro', 80),
      ('pelo:chongo', 'Chongo', 80),
      ('pelo:trenzas', 'Trenzas', 80),
      ('pelo:mohicano', 'Mohicano', 150),
      ('expresion:sorprendido', 'Sorprendido', 40),
      ('expresion:triste', 'Triste', 40),
      ('expresion:lengua', 'Lengua', 40),
      ('expresion:malvado', 'Malvado', 80),
      ('expresion:loco', 'Loco', 80),
      ('expresion:furia', 'Furia', 150),
      ('casco:gorro', 'Gorro', 40),
      ('casco:gorraatras', 'Gorra al revés', 40),
      ('casco:vaquero', 'Sombrero vaquero', 80),
      ('casco:cuernos', 'Cuernos', 150),
      ('casco:corona', 'Corona', 250),
      ('lentes:redondos', 'Redondos', 40),
      ('lentes:sol', 'De sol', 80),
      ('lentes:parche', 'Parche', 150),
      ('marca:pecas', 'Pecas', 40),
      ('marca:rayo', 'Rayo', 80),
      ('marca:vidrio', 'Raspones', 80),
      ('ropa:jersey', 'Jersey', 40),
      ('ropa:chaleco', 'Chaleco reflejante', 40),
      ('ropa:hawaiana', 'Hawaiana', 80),
      ('ropa:bata', 'Bata', 80),
      ('ropa:cuero', 'Chamarra de cuero', 80),
      ('ropa:traje', 'Traje', 150),
      ('arma:batemetal', 'Bate de metal', 80),
      ('arma:martillo', 'Martillo', 80),
      ('arma:pala', 'Pala', 80),
      ('arma:hacha', 'Hacha', 150),
      ('arma:guitarra', 'Guitarra', 150),
      ('arma:extintor', 'Extintor', 150)
  ) as t(articulo, nombre, precio)
  where t.articulo = p_articulo;
  if v_precio is null then raise exception 'Ese artículo no está a la venta'; end if;

  perform pg_advisory_xact_lock(hashtext(yo::text));
  if exists (select 1 from public.monedas_movimientos m where m.user_id = yo and m.tipo = 'tienda' and m.articulo = p_articulo) then
    return public.krsh_monedas_de(yo);   -- ya lo tenías: no se cobra otra vez
  end if;
  saldo := public.krsh_monedas_de(yo);
  if saldo < v_precio then raise exception 'No te alcanzan las monedas'; end if;
  insert into public.monedas_movimientos (user_id, cantidad, motivo, tipo, articulo)
  values (yo, -v_precio, 'Personaje: ' || v_nombre, 'tienda', p_articulo);
  return saldo - v_precio;
end;
$$;
revoke all on function public.comprar_articulo(text) from public, anon;
grant execute on function public.comprar_articulo(text) to authenticated;

-- ---------- 7. Objetos rotos: el cliente los anota y recepción confirma ----------
-- Los logros de objetos solo cuentan cuando recepción confirma.
alter table public.reservas add column if not exists rotos        jsonb;
alter table public.reservas add column if not exists rotos_total  integer;
alter table public.reservas add column if not exists rotos_estado text;          -- pendiente | confirmado
alter table public.reservas add column if not exists rotos_at     timestamptz;
alter table public.reservas add column if not exists rotos_por    uuid references auth.users(id) on delete set null;

-- Limpia lo que mandan: solo estos tipos, números enteros de 0 a 500
create or replace function public.krsh_limpiar_rotos(p jsonb)
returns jsonb
language sql
immutable
as $$
  select coalesce(jsonb_object_agg(k, n), '{}'::jsonb)
  from (
    select k, greatest(0, least(500, coalesce((p->>k)::numeric, 0)::int)) as n
    from unnest(array['vidrio','ceramica','electronicos','pantallas','muebles','otros']) as k
  ) t
  where n > 0;
$$;

-- Lo más que puede traer la sesión: objetos del paquete + 3 de margen + objetos de extras y canjes
create or replace function public.krsh_tope_rotos(r public.reservas)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.objetos from public.paquetes p where p.id = r.paquete_id), 0) + 3
    + coalesce((
        select sum(coalesce(x.objetos, 0) * coalesce((e->>'cantidad')::int, 0))::int
        from jsonb_array_elements(coalesce(r.extras, '[]'::jsonb) || coalesce(r.canjes, '[]'::jsonb)) e
        join public.extras x on x.id = (e->>'id')::bigint
      ), 0);
$$;

create or replace function public.reportar_objetos(p_reserva bigint, p_detalle jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.reservas;
  limpio jsonb;
  tot int;
  tope int;
begin
  select * into r from public.reservas where id = p_reserva and user_id = auth.uid();
  if r.id is null then raise exception 'No encontramos esa reserva'; end if;
  if not r.pagado then raise exception 'Recepción todavía no marca tu sesión como pagada'; end if;
  if r.rotos_estado is not null then raise exception 'Ya anotaste los objetos de esta sesión'; end if;
  limpio := public.krsh_limpiar_rotos(p_detalle);
  select coalesce(sum(value::int), 0) into tot from jsonb_each_text(limpio);
  if tot = 0 then raise exception 'Anota al menos un objeto'; end if;
  tope := public.krsh_tope_rotos(r);
  if tot > tope then raise exception 'Tu sesión trae hasta % objetos', tope; end if;
  update public.reservas
     set rotos = limpio, rotos_total = tot, rotos_estado = 'pendiente', rotos_at = now()
   where id = r.id;
  return tot;
end;
$$;
revoke all on function public.reportar_objetos(bigint, jsonb) from public, anon;
grant execute on function public.reportar_objetos(bigint, jsonb) to authenticated;

-- Recepción confirma (o corrige, o anota si el cliente no lo hizo)
create or replace function public.admin_objetos(p_reserva bigint, p_detalle jsonb)
returns public.reservas
language plpgsql
security definer
set search_path = public
as $$
declare
  limpio jsonb;
  r public.reservas;
begin
  if not public.es_admin() then raise exception 'Solo el staff puede confirmar'; end if;
  limpio := public.krsh_limpiar_rotos(p_detalle);
  update public.reservas
     set rotos = limpio,
         rotos_total = (select coalesce(sum(value::int), 0) from jsonb_each_text(limpio)),
         rotos_estado = 'confirmado',
         rotos_at = coalesce(rotos_at, now()),
         rotos_por = auth.uid()
   where id = p_reserva
  returning * into r;
  if r.id is null then raise exception 'No encontramos esa reserva'; end if;
  return r;
end;
$$;
revoke all on function public.admin_objetos(bigint, jsonb) from public, anon;
grant execute on function public.admin_objetos(bigint, jsonb) to authenticated;
