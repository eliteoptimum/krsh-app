-- =====================================================
--  KRSH · Versión 2.0.22
--  Fecha de nacimiento (15 años mínimo; de 15 a 17 el tutor firma en recepción), tallas del equipo,
--  equipo a la venta (overol, guantes, botas, careta), volver a activar una
--  membresía cancelada para el próximo mes, y la sección "Página" del panel
--  (foto de fondo y logo que se cambian desde el celular).
--
--  Copia TODO este archivo, pégalo en Supabase > SQL Editor y presiona "Run".
--  Se puede correr más de una vez sin problema.
-- =====================================================


-- =====================================================
--  1. EDAD
--  15 a 17 años: el tutor firma la carta responsiva EN PERSONA en recepción.
--  Menores de 15 no pueden reservar.
-- =====================================================
-- Edad (años cumplidos) a partir de la fecha de nacimiento
create or replace function public.krsh_edad(p_nac date)
returns int language sql immutable as $$
  select case when p_nac is null then null else extract(year from age(current_date, p_nac))::int end;
$$;


-- =====================================================
--  2. RESERVAS: tallas del equipo y datos de menores
-- =====================================================
alter table public.reservas add column if not exists tallas jsonb not null default '[]'::jsonb;  -- [{nombre, overol, guantes, botas}]
alter table public.reservas add column if not exists menor  jsonb;                               -- {edad}: el tutor firma la responsiva en recepción

-- Antes de guardar la reserva: revisa la fecha de nacimiento y marca si es menor de edad
-- y limpia las tallas que manda la app.
create or replace function public.revisar_edad()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_nac date; v_edad int; t jsonb; limpio jsonb := '[]'::jsonb;
begin
  -- Tallas: solo valores conocidos
  if new.tallas is null or jsonb_typeof(new.tallas) <> 'array' then new.tallas := '[]'::jsonb; end if;
  for t in select * from jsonb_array_elements(new.tallas) limit 60 loop
    limpio := limpio || jsonb_build_array(jsonb_build_object(
      'nombre',  left(coalesce(t->>'nombre', ''), 60),
      'overol',  case when t->>'overol'  in ('S', 'M', 'L', 'XL') then t->>'overol' end,
      'guantes', case when t->>'guantes' in ('S', 'M', 'L') then t->>'guantes' end,
      'botas',   case when t->>'botas' ~ '^(2[2-9]|3[0-5])(\.5)?$|^36$' then t->>'botas' end));
  end loop;
  new.tallas := limpio;
  new.menor := null;

  if new.user_id is null then return new; end if;
  begin
    select nullif(raw_user_meta_data->>'nacimiento', '')::date into v_nac from auth.users where id = new.user_id;
  exception when others then v_nac := null;
  end;
  if v_nac is null then raise exception 'FALTA_NACIMIENTO'; end if;
  v_edad := public.krsh_edad(v_nac);
  if v_edad < 15 then raise exception 'MENOR_DE_15'; end if;   -- edad mínima: 15 años
  if v_edad < 18 then
    new.menor := jsonb_build_object('edad', v_edad);   -- recepción pide al tutor que firme la responsiva
  end if;
  return new;
end $$;
revoke all on function public.revisar_edad() from public, anon, authenticated;
drop trigger if exists revisar_edad on public.reservas;
create trigger revisar_edad before insert on public.reservas
  for each row execute function public.revisar_edad();


-- =====================================================
--  3. EQUIPO A LA VENTA (overol, guantes, botas, careta)
--  talla_tipo dice qué tallas se eligen: overol (S–XL), guantes (S–L), botas (22–36).
-- =====================================================
alter table public.extras add column if not exists talla_tipo text check (talla_tipo is null or talla_tipo in ('overol', 'guantes', 'botas'));
alter table public.extras add column if not exists venta boolean not null default false;   -- es para llevártelo

insert into public.extras (nombre, precio, precio_max, icono, grupo, objetos, minutos, personas, orden, talla_tipo, venta, monedas)
select v.* from (values
  ('Overol',               300, null::numeric, 'overol',  'Equipo para llevarte', 0, 0, 0, 20, 'overol',  true, null::int),
  ('Guantes',               50, null,          'guantes', 'Equipo para llevarte', 0, 0, 0, 21, 'guantes', true, null),
  ('Botas de seguridad',   500, null,          'botas',   'Equipo para llevarte', 0, 0, 0, 22, 'botas',   true, null),
  ('Careta',               200, null,          'careta',  'Equipo para llevarte', 0, 0, 0, 23, null,      true, null)
) as v(nombre, precio, precio_max, icono, grupo, objetos, minutos, personas, orden, talla_tipo, venta, monedas)
where not exists (select 1 from public.extras e where e.nombre = v.nombre);

-- El total lo sigue calculando el servidor. Ahora también guarda la talla de cada pieza.
create or replace function public.calcular_total()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  base numeric; suma numeric := 0; limpio jsonb := '[]'::jsonb; e jsonb; q int; ex public.extras%rowtype;
  v_tallas jsonb; v_t text; i int;
begin
  select precio into base from public.paquetes where id = new.paquete_id;
  if new.extras is null or jsonb_typeof(new.extras) <> 'array' then new.extras := '[]'::jsonb; end if;
  for e in select * from jsonb_array_elements(new.extras) loop
    q := greatest(0, least(20, coalesce((e->>'cantidad')::int, 0)));
    continue when q = 0;
    select * into ex from public.extras where id = (e->>'id')::bigint and activo;
    if not found then raise exception 'EXTRA_INVALIDO'; end if;
    suma := suma + ex.precio * q;
    v_tallas := '[]'::jsonb;
    if ex.talla_tipo is not null then
      for i in 0 .. q - 1 loop
        v_t := e->'tallas'->>i;
        if v_t is null or not (
             (ex.talla_tipo = 'overol'  and v_t in ('S', 'M', 'L', 'XL'))
          or (ex.talla_tipo = 'guantes' and v_t in ('S', 'M', 'L'))
          or (ex.talla_tipo = 'botas'   and v_t ~ '^(2[2-9]|3[0-5])(\.5)?$|^36$')) then
          raise exception 'FALTA_TALLA';
        end if;
        v_tallas := v_tallas || to_jsonb(v_t);
      end loop;
    end if;
    limpio := limpio || jsonb_build_array(jsonb_build_object(
      'id', ex.id, 'nombre', ex.nombre, 'cantidad', q, 'precio', ex.precio,
      'icono', ex.icono, 'objetos', ex.objetos, 'minutos', ex.minutos)
      || case when ex.talla_tipo is not null then jsonb_build_object('tallas', v_tallas) else '{}'::jsonb end);
  end loop;
  new.extras := limpio;
  new.total := coalesce(base, 0) + suma;
  return new;
end $$;


-- =====================================================
--  4. MEMBRESÍA CANCELADA: elegir un plan para el próximo mes
--  Mientras la cancelada sigue vigente, el cliente puede elegir cualquier plan
--  (o armar uno KRSH Custom). Hoy no cambia nada: el plan nuevo empieza el día
--  siguiente a que termine la actual y se cobra como una renovación normal.
-- =====================================================
create or replace function public.programar_membresia(p_plan text, p_conf jsonb, p_terminos boolean, p_renovacion boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare m public.membresias; q jsonb; c public.membresia_config;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  if not coalesce(p_terminos, false) or not coalesce(p_renovacion, false) then raise exception 'FALTA_CONSENTIMIENTO'; end if;
  q := public.krsh_m_cotizar(nullif(p_plan, ''), coalesce(p_conf, '{}'));
  select * into c from public.membresia_config where id = 1;
  perform pg_advisory_xact_lock(hashtext('membresia:' || auth.uid()));
  select * into m from public.membresias
   where user_id = auth.uid() and estado = 'canceled' and periodo_fin >= current_date
   order by created_at desc limit 1 for update;
  if m.id is null then raise exception 'SIN_MEMBRESIA'; end if;
  update public.membresias set estado = 'active', renovacion_auto = true, cancelada_at = null, cancelada_por = null,
    cancelar_en_proveedor = false, config_siguiente = q, terminos_at = now(), renovacion_at = now(),
    terminos_version = c.terminos_version, updated_at = now()
  where id = m.id;
  perform public.krsh_m_evento(m.id, m.user_id, 'reactivada', 'Elegiste ' || (q->>'nombre') || ' para el próximo mes',
    'Empieza el ' || to_char(m.periodo_fin + 1, 'DD/MM/YYYY') || ' por ' || to_char((q->>'precio')::numeric, 'FM$999,999') ||
    ' al mes. Hasta entonces sigues usando tus accesos de ahora.', true, jsonb_build_object('antes', m.config, 'despues', q));
  return jsonb_build_object('ok', true, 'desde', m.periodo_fin + 1, 'config', q);
end $$;
revoke all on function public.programar_membresia(text, jsonb, boolean, boolean) from public, anon;
grant execute on function public.programar_membresia(text, jsonb, boolean, boolean) to authenticated;


-- =====================================================
--  5. SECCIÓN "PÁGINA" DEL PANEL: foto de fondo y logo
-- =====================================================
create table if not exists public.sitio_ajustes (
  id         int primary key default 1 check (id = 1),
  fondo_url  text,          -- foto de fondo de la página de inicio (vacío = la que viene con la página)
  logo_url   text,          -- logo (vacío = el logo KRSH de siempre)
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into public.sitio_ajustes (id) values (1) on conflict (id) do nothing;
alter table public.sitio_ajustes enable row level security;
drop policy if exists "todos ven los ajustes de la pagina" on public.sitio_ajustes;
create policy "todos ven los ajustes de la pagina" on public.sitio_ajustes for select to anon, authenticated using (true);
revoke all on public.sitio_ajustes from anon, authenticated;
grant select on public.sitio_ajustes to anon, authenticated;

-- Solo el staff cambia la foto o el logo. Mandar '' regresa al original.
create or replace function public.admin_guardar_pagina(p_fondo text default null, p_logo text default null)
returns public.sitio_ajustes language plpgsql security definer set search_path = public as $$
declare r public.sitio_ajustes;
begin
  if not public.es_admin() then raise exception 'NO_ADMIN'; end if;
  if (p_fondo is not null and p_fondo <> '' and p_fondo !~ '^https://') or (p_logo is not null and p_logo <> '' and p_logo !~ '^https://') then
    raise exception 'URL_INVALIDA';
  end if;
  update public.sitio_ajustes set
    fondo_url = case when p_fondo is null then fondo_url else nullif(p_fondo, '') end,
    logo_url  = case when p_logo  is null then logo_url  else nullif(p_logo, '')  end,
    updated_at = now(), updated_by = auth.uid()
  where id = 1 returning * into r;
  return r;
end $$;
revoke all on function public.admin_guardar_pagina(text, text) from public, anon;
grant execute on function public.admin_guardar_pagina(text, text) to authenticated;

-- Carpeta pública "pagina" en Storage para las fotos (cualquiera las ve; solo el staff sube)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pagina', 'pagina', true, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 8388608, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "krsh pagina: todos ven" on storage.objects;
create policy "krsh pagina: todos ven" on storage.objects for select to anon, authenticated using (bucket_id = 'pagina');
drop policy if exists "krsh pagina: staff sube" on storage.objects;
create policy "krsh pagina: staff sube" on storage.objects for insert to authenticated with check (bucket_id = 'pagina' and public.es_admin());
drop policy if exists "krsh pagina: staff cambia" on storage.objects;
create policy "krsh pagina: staff cambia" on storage.objects for update to authenticated using (bucket_id = 'pagina' and public.es_admin());
drop policy if exists "krsh pagina: staff borra" on storage.objects;
create policy "krsh pagina: staff borra" on storage.objects for delete to authenticated using (bucket_id = 'pagina' and public.es_admin());


-- =====================================================
--  6. PERMISOS PARA LAS FUNCIONES DEL SERVIDOR (service_role)
-- =====================================================
grant all on public.sitio_ajustes to service_role;
grant execute on function public.krsh_edad(date), public.revisar_edad(),
  public.programar_membresia(text, jsonb, boolean, boolean), public.admin_guardar_pagina(text, text) to service_role;


-- Revisión: deben salir 4 filas con "si"
select 'edad en reservas' as que, case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'reservas' and column_name = 'menor') then 'si' else 'NO' end as listo
union all select 'tallas en reservas', case when exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'reservas' and column_name = 'tallas') then 'si' else 'NO' end
union all select 'equipo a la venta', case when (select count(*) from public.extras where venta) >= 4 then 'si' else 'NO' end
union all select 'pagina (fondo y logo)', case when exists (select 1 from storage.buckets where id = 'pagina') then 'si' else 'NO' end;
