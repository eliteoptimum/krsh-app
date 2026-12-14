-- =====================================================
--  KRSH · Versión 2.2.0 · Créditos para elegir qué romper
--  Copia TODO este archivo, pégalo en Supabase > SQL Editor y presiona "Run".
--  Se puede correr más de una vez sin problema.
--
--  Qué hace:
--   1. Tamaños S, M y L con su costo en créditos (S 1 · M 2 · L 4) y el
--      máximo de piezas L por ronda (1).
--   2. Créditos y tope de objetos en cada paquete (por ronda).
--   3. Catálogo de objetos que el cliente puede elegir (el staff lo edita
--      desde el panel y puede marcar un objeto como "agotado").
--   4. La selección se guarda en cada reserva ("seleccion"). El servidor
--      revisa créditos, tope de objetos y piezas L: nadie se los puede saltar.
--   5. El cliente puede cambiar su selección hasta 2 horas antes.
--      Recepción la puede cambiar en cualquier momento.
--  Las reservas que ya existían no cambian: quedan como "KRSH elige".
-- =====================================================


-- =====================================================
--  1. TAMAÑOS (costo en créditos)
-- =====================================================
create table if not exists public.objetos_tamanos (
  tamano        text primary key check (tamano in ('S', 'M', 'L')),
  nombre        text not null,
  creditos      int  not null check (creditos between 1 and 50),
  max_por_ronda int  check (max_por_ronda is null or max_por_ronda between 0 and 50),  -- vacío = sin límite
  descripcion   text,
  orden         int  not null default 0
);
insert into public.objetos_tamanos (tamano, nombre, creditos, max_por_ronda, descripcion, orden) values
  ('S', 'Chico',   1, null, 'Vasos, botellas, platos, tazas', 1),
  ('M', 'Mediano', 2, null, 'Floreros, macetas, teclados, cajones', 2),
  ('L', 'Grande',  4, 1,    'Impresoras, monitores, sillas', 3)
on conflict (tamano) do nothing;

alter table public.objetos_tamanos enable row level security;
drop policy if exists "todos ven tamanos" on public.objetos_tamanos;
create policy "todos ven tamanos" on public.objetos_tamanos for select to anon, authenticated using (true);
drop policy if exists "admins cambian tamanos" on public.objetos_tamanos;
create policy "admins cambian tamanos" on public.objetos_tamanos for update to authenticated
  using (public.es_admin()) with check (public.es_admin());
grant select on public.objetos_tamanos to anon, authenticated;
grant update on public.objetos_tamanos to authenticated;


-- =====================================================
--  2. CRÉDITOS Y TOPE DE OBJETOS EN CADA PAQUETE (por ronda)
--  Los valores salen de las especificaciones que ya tiene cada paquete.
--  Solo se llenan si están vacíos: si luego los cambias en el panel, no se pisan.
-- =====================================================
alter table public.paquetes add column if not exists creditos    int check (creditos is null or creditos between 0 and 500);
alter table public.paquetes add column if not exists objetos_max int check (objetos_max is null or objetos_max between 0 and 500);

update public.paquetes p set
  creditos    = coalesce(p.creditos, v.creditos),
  objetos_max = coalesce(p.objetos_max, v.objetos_max)
from (values
  ('First Break',       13, 10),
  ('Double Damage',     22, 18),
  ('Total Chaos',       36, 25),
  ('Full Destruction',  43, 30),
  ('The VIP Room',      50, 35),
  ('Date Night',        26, 22),
  ('Squad Destruction', 50, 35),
  ('Blackout Session',  50, 35),
  ('Birthday 6',        50, 35),
  ('Birthday 8',        50, 35),
  ('Birthday 10',       50, 35)
) as v(nombre, creditos, objetos_max)
where p.nombre = v.nombre;


-- =====================================================
--  3. CATÁLOGO DE OBJETOS
--  categoria usa las mismas que "Objetos rotos": vidrio, ceramica,
--  electronicos, pantallas, muebles, otros.
--  disponible = false → se ve como "Agotado" y no se puede elegir.
--  activo = false → ya no se muestra.
-- =====================================================
create table if not exists public.objetos_catalogo (
  id          bigint generated always as identity primary key,
  nombre      text    not null check (char_length(nombre) between 1 and 60),
  tamano      text    not null references public.objetos_tamanos(tamano),
  categoria   text    not null default 'otros' check (categoria in ('vidrio', 'ceramica', 'electronicos', 'pantallas', 'muebles', 'otros')),
  descripcion text    check (descripcion is null or char_length(descripcion) <= 120),
  orden       int     not null default 0,
  disponible  boolean not null default true,
  activo      boolean not null default true,
  created_at  timestamptz not null default now()
);

-- Catálogo inicial (propuesta: cámbialo desde el panel cuando quieras)
insert into public.objetos_catalogo (nombre, tamano, categoria, descripcion, orden)
select v.* from (values
  ('Vaso de vidrio',        'S', 'vidrio',       null::text,                    1),
  ('Botella de vidrio',     'S', 'vidrio',       null,                          2),
  ('Frasco',                'S', 'vidrio',       null,                          3),
  ('Florero de vidrio',     'M', 'vidrio',       null,                          4),
  ('Plato',                 'S', 'ceramica',     null,                         10),
  ('Taza',                  'S', 'ceramica',     null,                         11),
  ('Tazón',                 'S', 'ceramica',     null,                         12),
  ('Maceta',                'M', 'ceramica',     null,                         13),
  ('Jarrón',                'M', 'ceramica',     null,                         14),
  ('Teléfono',              'S', 'electronicos', 'Fijo o celular viejo',       20),
  ('Teclado',               'M', 'electronicos', null,                         21),
  ('Radio o bocina',        'M', 'electronicos', null,                         22),
  ('Impresora',             'L', 'electronicos', null,                         23),
  ('Monitor',               'L', 'pantallas',    'Sujeto a disponibilidad',    30),
  ('Cajón',                 'M', 'muebles',      null,                         40),
  ('Silla',                 'L', 'muebles',      null,                         41),
  ('Mesa pequeña',          'L', 'muebles',      'Sujeto a disponibilidad',    42),
  ('Figura decorativa',     'S', 'otros',        null,                         50)
) as v(nombre, tamano, categoria, descripcion, orden)
where not exists (select 1 from public.objetos_catalogo);

alter table public.objetos_catalogo enable row level security;
drop policy if exists "todos ven el catalogo" on public.objetos_catalogo;
create policy "todos ven el catalogo" on public.objetos_catalogo for select to anon, authenticated
  using (activo or public.es_admin());
drop policy if exists "admins editan el catalogo" on public.objetos_catalogo;
create policy "admins editan el catalogo" on public.objetos_catalogo for all to authenticated
  using (public.es_admin()) with check (public.es_admin());
grant select on public.objetos_catalogo to anon, authenticated;
grant insert, update, delete on public.objetos_catalogo to authenticated;

-- El staff también puede cambiar créditos y tope de cada paquete desde el panel
create or replace function public.admin_paquete_creditos(p_id bigint, p_creditos int, p_objetos_max int)
returns public.paquetes language plpgsql security definer set search_path = public as $$
declare p public.paquetes;
begin
  if not public.es_admin() then raise exception 'NO_ADMIN'; end if;
  update public.paquetes set
    creditos    = greatest(0, least(500, p_creditos)),
    objetos_max = greatest(0, least(500, p_objetos_max))
  where id = p_id returning * into p;
  if p.id is null then raise exception 'NO_EXISTE'; end if;
  return p;
end $$;
revoke all on function public.admin_paquete_creditos(bigint, int, int) from public, anon;
grant execute on function public.admin_paquete_creditos(bigint, int, int) to authenticated;


-- =====================================================
--  4. SELECCIÓN EN CADA RESERVA
--  seleccion = {
--    krsh: true|false,                  -- true = "Que KRSH elija por mí"
--    items: [{id, nombre, tamano, categoria, cantidad, creditos}],
--    creditos_usados, creditos_total, objetos, objetos_max, l, l_max,
--    cambiada_at, cambiada_por ('cliente' | 'staff')
--  }
-- =====================================================
alter table public.reservas add column if not exists seleccion jsonb;

-- Revisa y limpia una selección contra el paquete. La usan el trigger y las funciones de abajo.
create or replace function public.krsh_revisar_seleccion(p_paquete bigint, p_sel jsonb)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  pq public.paquetes; e jsonb; q int; o public.objetos_catalogo; t public.objetos_tamanos;
  items jsonb := '[]'::jsonb; usados int := 0; objetos int := 0; n_l int := 0;
  rondas int; cred_total int; obj_total int; l_max int; vistos bigint[] := '{}';
begin
  select * into pq from public.paquetes where id = p_paquete;
  rondas     := greatest(1, coalesce(pq.rondas, 1));
  cred_total := coalesce(pq.creditos, 0) * rondas;
  obj_total  := coalesce(pq.objetos_max, 0) * rondas;
  select max_por_ronda * rondas into l_max from public.objetos_tamanos where tamano = 'L';

  if p_sel is not null and jsonb_typeof(p_sel->'items') = 'array' and not coalesce((p_sel->>'krsh')::boolean, false) then
    for e in select * from jsonb_array_elements(p_sel->'items') limit 100 loop
      q := greatest(0, least(500, coalesce((e->>'cantidad')::int, 0)));
      continue when q = 0;
      select * into o from public.objetos_catalogo where id = (e->>'id')::bigint and activo;
      if not found then raise exception 'OBJETO_INVALIDO'; end if;
      if not o.disponible then raise exception 'OBJETO_AGOTADO'; end if;
      if o.id = any(vistos) then continue; end if;
      vistos := vistos || o.id;
      select * into t from public.objetos_tamanos where tamano = o.tamano;
      usados  := usados + t.creditos * q;
      objetos := objetos + q;
      if o.tamano = 'L' then n_l := n_l + q; end if;
      items := items || jsonb_build_array(jsonb_build_object(
        'id', o.id, 'nombre', o.nombre, 'tamano', o.tamano, 'categoria', o.categoria,
        'cantidad', q, 'creditos', t.creditos));
    end loop;
  end if;

  if usados > cred_total then raise exception 'CREDITOS_EXCEDIDOS'; end if;
  if obj_total > 0 and objetos > obj_total then raise exception 'TOPE_OBJETOS'; end if;
  if l_max is not null and n_l > l_max then raise exception 'MAX_L'; end if;

  return jsonb_build_object(
    'krsh', jsonb_array_length(items) = 0,
    'items', items,
    'creditos_usados', usados, 'creditos_total', cred_total,
    'objetos', objetos, 'objetos_max', obj_total,
    'l', n_l, 'l_max', l_max);
end $$;
revoke all on function public.krsh_revisar_seleccion(bigint, jsonb) from public, anon, authenticated;

-- Al crear la reserva: si no trae selección (o es de una versión vieja de la app), queda "KRSH elige"
create or replace function public.revisar_seleccion()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.seleccion := public.krsh_revisar_seleccion(new.paquete_id, new.seleccion)
                   || jsonb_build_object('cambiada_at', now(), 'cambiada_por', 'cliente');
  return new;
end $$;
revoke all on function public.revisar_seleccion() from public, anon, authenticated;
drop trigger if exists revisar_seleccion on public.reservas;
create trigger revisar_seleccion before insert on public.reservas
  for each row execute function public.revisar_seleccion();

-- Cambiar la selección después de reservar.
-- Cliente: solo su reserva, no cancelada y hasta 2 horas antes.  Staff: siempre.
create or replace function public.cambiar_seleccion(p_reserva bigint, p_seleccion jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.reservas; v jsonb; staff boolean := public.es_admin();
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  select * into r from public.reservas where id = p_reserva for update;
  if r.id is null or (not staff and r.user_id is distinct from auth.uid()) then raise exception 'NO_EXISTE'; end if;
  if r.estado = 'cancelada' then raise exception 'RESERVA_CANCELADA'; end if;
  if not staff and (r.fecha + r.hora::time - interval '2 hours') <= (now() at time zone 'America/Mexico_City') then
    raise exception 'SELECCION_CERRADA';
  end if;
  v := public.krsh_revisar_seleccion(r.paquete_id, p_seleccion)
       || jsonb_build_object('cambiada_at', now(), 'cambiada_por', case when staff and r.user_id is distinct from auth.uid() then 'staff' else 'cliente' end);
  update public.reservas set seleccion = v where id = r.id;
  return v;
end $$;
revoke all on function public.cambiar_seleccion(bigint, jsonb) from public, anon;
grant execute on function public.cambiar_seleccion(bigint, jsonb) to authenticated;

-- Reservas que ya existían: "KRSH elige"
update public.reservas r
   set seleccion = jsonb_build_object('krsh', true, 'items', '[]'::jsonb, 'creditos_usados', 0,
                     'creditos_total', coalesce(p.creditos, 0) * greatest(1, coalesce(p.rondas, 1)),
                     'objetos', 0, 'objetos_max', coalesce(p.objetos_max, 0) * greatest(1, coalesce(p.rondas, 1)),
                     'l', 0, 'l_max', 1 * greatest(1, coalesce(p.rondas, 1)))
  from public.paquetes p
 where p.id = r.paquete_id and r.seleccion is null;


-- =====================================================
--  5. PREPARAR EL DÍA (panel): cuántos objetos de cada uno se necesitan
-- =====================================================
create or replace function public.admin_preparar_objetos(p_fecha date)
returns table (id bigint, nombre text, tamano text, categoria text, cantidad bigint, reservas bigint)
language sql stable security definer set search_path = public as $$
  select (i->>'id')::bigint, i->>'nombre', i->>'tamano', i->>'categoria',
         sum((i->>'cantidad')::int), count(distinct r.id)
  from public.reservas r, jsonb_array_elements(coalesce(r.seleccion->'items', '[]'::jsonb)) i
  where public.es_admin() and r.fecha = p_fecha and r.estado <> 'cancelada'
  group by 1, 2, 3, 4
  order by 3 desc, 2;
$$;
revoke all on function public.admin_preparar_objetos(date) from public, anon;
grant execute on function public.admin_preparar_objetos(date) to authenticated;


-- Revisión rápida: debe decir "si" en las 4 filas
select 'tamaños' as que, case when (select count(*) from public.objetos_tamanos) = 3 then 'si' else 'NO' end as ok
union all select 'créditos en paquetes', case when not exists (select 1 from public.paquetes where activo and creditos is null) then 'si' else 'NO' end
union all select 'catálogo', case when (select count(*) from public.objetos_catalogo) > 0 then 'si' else 'NO' end
union all select 'selección en reservas', case when not exists (select 1 from public.reservas where seleccion is null) then 'si' else 'NO' end;
