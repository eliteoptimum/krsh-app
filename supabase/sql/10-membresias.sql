-- =====================================================
--  KRSH · Versión 2.0.17 · KRSH Memberships + KRSH CUSTOM
--  Copia TODO este archivo, pégalo en Supabase > SQL Editor y presiona "Run".
--  Se puede correr más de una vez sin problema.
--  Necesita que antes hayas corrido supabase-avisos-push.sql.
--
--  Qué hace:
--   1. Reglas de precio editables desde el panel: precio por cantidad de accesos, experiencias base,
--      beneficios (con su precio y sus reglas), accesos adicionales y límites.
--   2. Planes prediseñados (Starter, Frequent, MAX) = configuraciones guardadas del MISMO sistema.
--      KRSH CUSTOM = el cliente arma la suya. Las dos usan la misma fórmula, calculada aquí en el servidor.
--   3. Membresías con estados, ciclos mensuales y accesos (cada acceso se usa una sola vez).
--      Cada membresía guarda una copia de lo que contrató (si después cambian precios, no le afecta).
--   4. Reservar con un acceso: el servidor calcula el upgrade (precio del paquete − experiencia base).
--   5. Descuento de miembro cuando reserva pagando normal (no se junta con el acceso).
--   6. Pagos: se registran una sola vez aunque el proveedor mande el aviso dos veces.
--      Hoy el staff puede registrar el pago en recepción. Mercado Pago / Apple Pay quedan listos para conectarse.
--   7. Cambios de membresía: se aplican en el siguiente ciclo. Sin prorrateo automático.
--   8. Historial y auditoría de todo, avisos al celular y revisión diaria.
--  Los créditos de inventario S/M/L NO se tocan: los accesos son otra cosa.
--
--  TODOS LOS PRECIOS DE AQUÍ SON PROPUESTAS: KRSH los aprueba o cambia en el panel de staff.
-- =====================================================

-- =====================================================
--  1. REGLAS (todo editable desde el panel)
-- =====================================================
create table if not exists public.membresia_config (
  id              int primary key default 1 check (id = 1),
  custom_activo   boolean not null default true,       -- KRSH CUSTOM encendido / apagado
  min_accesos     int not null default 2 check (min_accesos between 1 and 30),
  max_accesos     int not null default 10 check (max_accesos between 1 and 40),
  extra_activo    boolean not null default true,       -- accesos adicionales permitidos
  extra_precio    numeric not null default 449 check (extra_precio >= 0),
  extra_max       int not null default 2 check (extra_max between 0 and 20),
  dias_gracia     int not null default 3 check (dias_gracia between 0 and 30),
  arrastre_max    int not null default 0 check (arrastre_max between 0 and 30), -- 0 = los accesos no se acumulan
  prorrateo       boolean not null default false,      -- regla reservada: hoy los cambios van al siguiente ciclo
  terminos_version text not null default '2026-11',
  updated_at      timestamptz not null default now()
);
insert into public.membresia_config (id) values (1) on conflict (id) do nothing;

-- Precio mensual según cuántos accesos (sin beneficios)
create table if not exists public.membresia_tarifas (
  accesos   int primary key check (accesos between 1 and 30),
  precio    numeric not null check (precio > 0),
  activo    boolean not null default true
);
insert into public.membresia_tarifas (accesos, precio) values (2, 949), (4, 1699), (6, 2499), (8, 3199)
on conflict (accesos) do nothing;

-- Experiencias que pueden ser la base de cada acceso. El valor del acceso = precio de esa experiencia.
create table if not exists public.membresia_bases (
  paquete         text primary key,                    -- nombre del paquete (ej. First Break)
  recargo_acceso  numeric not null default 0 check (recargo_acceso >= 0),  -- cuánto más cuesta al mes cada acceso
  activo          boolean not null default false,
  orden           int not null default 0
);
insert into public.membresia_bases (paquete, recargo_acceso, activo, orden) values
  ('First Break', 0, true, 1), ('Double Damage', 400, false, 2), ('Total Chaos', 800, false, 3)
on conflict (paquete) do nothing;

-- Beneficios que se pueden agregar
create table if not exists public.membresia_beneficios (
  id          text primary key check (id ~ '^[a-z0-9_]{2,30}$'),
  nombre      text not null check (nombre !~* 'ilimitad'),
  descripcion text,
  tipo        text not null check (tipo in ('descuento', 'prioridad', 'cumpleanos', 'otro')),
  valor       numeric not null default 0,              -- para descuento: el %
  precio      numeric not null default 0 check (precio >= 0), -- cuánto suma al mes
  grupo       text,                                    -- solo se puede elegir UNO por grupo
  min_accesos int not null default 0,                  -- disponible desde N accesos
  activo      boolean not null default true,
  orden       int not null default 0
);
insert into public.membresia_beneficios (id, nombre, descripcion, tipo, valor, precio, grupo, min_accesos, orden) values
  ('desc5',     '5% de descuento',  'En experiencias adicionales que pagues aparte.', 'descuento', 5,  50, 'descuento', 0, 1),
  ('desc10',    '10% de descuento', 'En experiencias adicionales que pagues aparte.', 'descuento', 10, 150, 'descuento', 4, 2),
  ('desc15',    '15% de descuento', 'En experiencias adicionales que pagues aparte.', 'descuento', 15, 250, 'descuento', 6, 3),
  ('prioridad', 'Acceso prioritario', 'Reservas con prioridad en horarios con mucha demanda.', 'prioridad', 0, 150, null, 4, 4),
  ('cumple',    'Beneficio de cumpleaños', 'Un regalo especial en tu mes de cumpleaños.', 'cumpleanos', 0, 100, null, 6, 5)
on conflict (id) do nothing;

-- Planes prediseñados = configuraciones guardadas (accesos + base + beneficios) con su precio de paquete
create table if not exists public.membresia_planes (
  id          text primary key check (id ~ '^[a-z0-9_]{2,30}$'),
  nombre      text not null check (char_length(nombre) between 2 and 40 and nombre !~* 'ilimitad'),
  precio      numeric not null check (precio > 0),
  accesos     int not null check (accesos between 1 and 30),
  base        text not null default 'First Break',
  beneficios  text[] not null default '{}',            -- ids de membresia_beneficios
  recomendado boolean not null default false,
  activo      boolean not null default true,
  orden       int not null default 0,
  updated_at  timestamptz not null default now()
);
insert into public.membresia_planes (id, nombre, precio, accesos, beneficios, recomendado, orden) values
  ('starter',  'KRSH Starter',   999, 2, array['desc5'], false, 1),
  ('frequent', 'KRSH Frequent', 1999, 4, array['desc10', 'prioridad'], true, 2),
  ('max',      'KRSH MAX',      2999, 6, array['desc15', 'prioridad', 'cumple'], false, 3)
on conflict (id) do nothing;

-- Qué paquetes se pueden pagar con un acceso (los 5 principales)
alter table public.paquetes add column if not exists acepta_acceso boolean not null default false;
update public.paquetes set acepta_acceso = true
 where nombre in ('First Break', 'Double Damage', 'Total Chaos', 'Full Destruction', 'The VIP Room') and not acepta_acceso;

-- =====================================================
--  2. MEMBRESÍAS, CICLOS, ACCESOS, PAGOS, HISTORIAL
-- =====================================================
create table if not exists public.membresias (
  id               bigint generated always as identity primary key,
  user_id          uuid not null references auth.users(id) on delete cascade,
  plan_id          text references public.membresia_planes(id),   -- null = KRSH CUSTOM
  config           jsonb not null,                   -- COPIA de lo contratado (accesos, base, beneficios, precio…)
  config_siguiente jsonb,                            -- cambio pedido: se aplica al renovar
  estado           text not null default 'pending_payment'
                   check (estado in ('pending_payment', 'active', 'past_due', 'canceled', 'expired', 'suspended')),
  precio           numeric not null,
  accesos_ciclo    int not null,
  inicio           date,
  periodo_inicio   date,
  periodo_fin      date,
  gracia_hasta     date,
  renovacion_auto  boolean not null default true,
  terminos_at      timestamptz not null,
  renovacion_at    timestamptz not null,             -- autorizó la renovación automática
  terminos_version text not null,
  cancelada_at     timestamptz,
  cancelada_por    uuid,
  cancelar_en_proveedor boolean not null default false,
  proveedor        text,
  proveedor_ref    text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create unique index if not exists membresias_una_viva on public.membresias (user_id)
  where estado in ('pending_payment', 'active', 'past_due', 'suspended');
create index if not exists membresias_user on public.membresias (user_id, created_at desc);

create table if not exists public.membresia_ciclos (
  id            bigint generated always as identity primary key,
  membresia_id  bigint not null references public.membresias(id) on delete cascade,
  numero        int not null,
  inicio        date not null,
  fin           date not null,
  config        jsonb not null,
  accesos       int not null,
  arrastrados   int not null default 0,
  pago_id       bigint,
  created_at    timestamptz not null default now(),
  unique (membresia_id, numero),
  unique (membresia_id, inicio)
);

create table if not exists public.membresia_accesos (
  id            bigint generated always as identity primary key,
  membresia_id  bigint not null references public.membresias(id) on delete cascade,
  ciclo_id      bigint not null references public.membresia_ciclos(id) on delete cascade,
  user_id       uuid not null,
  origen        text not null default 'plan' check (origen in ('plan', 'extra', 'arrastre', 'staff')),
  desde         date not null,
  vence         date not null,
  reserva_id    bigint unique,                       -- un acceso = una reserva, nunca dos
  usado_at      timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists membresia_accesos_libres on public.membresia_accesos (membresia_id, vence) where reserva_id is null;

create table if not exists public.membresia_pagos (
  id            bigint generated always as identity primary key,
  membresia_id  bigint references public.membresias(id) on delete set null,
  user_id       uuid,
  proveedor     text not null,
  pago_ref      text not null,
  monto         numeric not null,
  estado        text not null check (estado in ('aprobado', 'rechazado', 'reembolsado')),
  resultado     text,
  metodo        text,
  datos         jsonb not null default '{}',
  registrado_por uuid,
  created_at    timestamptz not null default now(),
  unique (proveedor, pago_ref)
);

create table if not exists public.membresia_webhooks (
  id          bigint generated always as identity primary key,
  proveedor   text not null,
  evento_ref  text not null,
  payload     jsonb not null default '{}',
  procesado   boolean not null default false,
  error       text,
  created_at  timestamptz not null default now(),
  unique (proveedor, evento_ref)
);

create table if not exists public.membresia_eventos (
  id            bigint generated always as identity primary key,
  membresia_id  bigint references public.membresias(id) on delete cascade,
  user_id       uuid,
  tipo          text not null,
  titulo        text,
  texto         text,
  aviso         boolean not null default false,
  clave         text,
  datos         jsonb not null default '{}',
  por           uuid,
  created_at    timestamptz not null default now()
);
create unique index if not exists membresia_eventos_unico on public.membresia_eventos (membresia_id, tipo, clave) where clave is not null;
create index if not exists membresia_eventos_user on public.membresia_eventos (user_id, created_at desc);

alter table public.reservas add column if not exists usar_acceso     boolean not null default false;
alter table public.reservas add column if not exists membresia_id    bigint references public.membresias(id) on delete set null;
alter table public.reservas add column if not exists acceso_id       bigint references public.membresia_accesos(id) on delete set null;
alter table public.reservas add column if not exists precio_normal   numeric;
alter table public.reservas add column if not exists valor_acceso    numeric not null default 0;
alter table public.reservas add column if not exists upgrade         numeric not null default 0;
alter table public.reservas add column if not exists descuento_pct   numeric not null default 0;
alter table public.reservas add column if not exists descuento_monto numeric not null default 0;

-- =====================================================
--  3. SEGURIDAD (RLS): el cliente solo LEE lo suyo; nadie escribe directo
-- =====================================================
alter table public.membresia_config     enable row level security;
alter table public.membresia_tarifas    enable row level security;
alter table public.membresia_bases      enable row level security;
alter table public.membresia_beneficios enable row level security;
alter table public.membresia_planes     enable row level security;
alter table public.membresias           enable row level security;
alter table public.membresia_ciclos     enable row level security;
alter table public.membresia_accesos    enable row level security;
alter table public.membresia_pagos      enable row level security;
alter table public.membresia_webhooks   enable row level security;
alter table public.membresia_eventos    enable row level security;

revoke insert, update, delete on public.membresia_config, public.membresia_tarifas, public.membresia_bases,
  public.membresia_beneficios, public.membresia_planes, public.membresias, public.membresia_ciclos,
  public.membresia_accesos, public.membresia_pagos, public.membresia_eventos from anon, authenticated;
revoke all on public.membresia_webhooks from anon, authenticated;
grant select on public.membresia_config, public.membresia_tarifas, public.membresia_bases,
  public.membresia_beneficios, public.membresia_planes to anon, authenticated;
grant select on public.membresias, public.membresia_ciclos, public.membresia_accesos,
  public.membresia_pagos, public.membresia_eventos to authenticated;

drop policy if exists "reglas visibles" on public.membresia_config;
create policy "reglas visibles" on public.membresia_config for select to anon, authenticated using (true);
drop policy if exists "tarifas visibles" on public.membresia_tarifas;
create policy "tarifas visibles" on public.membresia_tarifas for select to anon, authenticated using (activo or public.es_admin());
drop policy if exists "bases visibles" on public.membresia_bases;
create policy "bases visibles" on public.membresia_bases for select to anon, authenticated using (activo or public.es_admin());
drop policy if exists "beneficios visibles" on public.membresia_beneficios;
create policy "beneficios visibles" on public.membresia_beneficios for select to anon, authenticated using (activo or public.es_admin());
drop policy if exists "planes visibles" on public.membresia_planes;
create policy "planes visibles" on public.membresia_planes for select to anon, authenticated using (activo or public.es_admin());
drop policy if exists "mi membresia" on public.membresias;
create policy "mi membresia" on public.membresias for select to authenticated using (user_id = auth.uid() or public.es_admin());
drop policy if exists "mis ciclos" on public.membresia_ciclos;
create policy "mis ciclos" on public.membresia_ciclos for select to authenticated
  using (public.es_admin() or exists (select 1 from public.membresias m where m.id = membresia_id and m.user_id = auth.uid()));
drop policy if exists "mis accesos" on public.membresia_accesos;
create policy "mis accesos" on public.membresia_accesos for select to authenticated using (user_id = auth.uid() or public.es_admin());
drop policy if exists "mis pagos" on public.membresia_pagos;
create policy "mis pagos" on public.membresia_pagos for select to authenticated using (user_id = auth.uid() or public.es_admin());
drop policy if exists "mis eventos" on public.membresia_eventos;
create policy "mis eventos" on public.membresia_eventos for select to authenticated using ((user_id = auth.uid() and aviso) or public.es_admin());

-- =====================================================
--  4. COTIZADOR (la ÚNICA fórmula de precio; la usan planes, CUSTOM, cambios y el panel)
-- =====================================================
-- p_plan: id de un plan prediseñado, o null para KRSH CUSTOM.
-- p_conf (solo CUSTOM): {"accesos": 4, "extra": 1, "base": "First Break", "beneficios": ["desc10", "prioridad"]}
-- Regresa la "copia" completa que se guarda en la membresía. Si algo no se permite, lanza un error.
create or replace function public.krsh_m_cotizar(p_plan text, p_conf jsonb)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  c public.membresia_config; pl public.membresia_planes; t public.membresia_tarifas; b public.membresia_bases;
  v_acc int; v_extra int := 0; v_base text; v_ben text[]; v_total int;
  v_precio numeric := 0; v_suelto numeric := 0; v_desglose jsonb := '[]'; v_lista jsonb := '[]';
  v_desc numeric := 0; v_prio boolean := false; v_cumple boolean := false; v_base_precio numeric;
  be record; v_grupos text[] := '{}';
begin
  select * into c from public.membresia_config where id = 1;
  if p_plan is not null then
    select * into pl from public.membresia_planes where id = p_plan and activo;
    if pl.id is null then raise exception 'PLAN_NO_EXISTE'; end if;
    v_acc := pl.accesos; v_base := pl.base; v_ben := pl.beneficios;
  else
    if not c.custom_activo then raise exception 'CUSTOM_APAGADO'; end if;
    v_acc   := coalesce((p_conf->>'accesos')::int, 0);
    v_extra := greatest(0, coalesce((p_conf->>'extra')::int, 0));
    v_base  := coalesce(nullif(p_conf->>'base', ''), 'First Break');
    select coalesce(array_agg(distinct x), '{}') into v_ben from jsonb_array_elements_text(coalesce(p_conf->'beneficios', '[]')) x;
    select * into t from public.membresia_tarifas where accesos = v_acc and activo;
    if t.accesos is null then raise exception 'ACCESOS_NO_DISPONIBLES'; end if;
    if v_extra > 0 and not c.extra_activo then raise exception 'EXTRA_NO_DISPONIBLE'; end if;
    if v_extra > c.extra_max then raise exception 'EXTRA_MAXIMO'; end if;
  end if;
  v_total := v_acc + v_extra;
  if p_plan is null and (v_total < c.min_accesos or v_total > c.max_accesos) then raise exception 'FUERA_DE_LIMITES'; end if;

  select * into b from public.membresia_bases where paquete = v_base and (activo or p_plan is not null);
  if b.paquete is null then raise exception 'BASE_NO_DISPONIBLE'; end if;
  select precio into v_base_precio from public.paquetes where nombre = v_base order by id limit 1;

  -- Precio por partes (es el precio de CUSTOM; para un plan sirve para mostrar cuánto se ahorra)
  select precio into v_suelto from public.membresia_tarifas where accesos = v_acc;
  if v_suelto is null then
    -- Plan con una cantidad que no tiene tarifa: se estima con la tarifa más cercana por acceso
    select round(precio / accesos * v_acc) into v_suelto from public.membresia_tarifas where activo order by abs(accesos - v_acc) limit 1;
  end if;
  v_desglose := v_desglose || jsonb_build_array(jsonb_build_object('concepto', v_acc || ' accesos al mes', 'monto', v_suelto));
  if v_extra > 0 then
    v_suelto := v_suelto + v_extra * c.extra_precio;
    v_desglose := v_desglose || jsonb_build_array(jsonb_build_object('concepto', v_extra || ' acceso' || case when v_extra > 1 then 's' else '' end || ' adicional' || case when v_extra > 1 then 'es' else '' end, 'monto', v_extra * c.extra_precio));
  end if;
  if b.recargo_acceso > 0 then
    v_suelto := v_suelto + v_total * b.recargo_acceso;
    v_desglose := v_desglose || jsonb_build_array(jsonb_build_object('concepto', 'Base ' || v_base, 'monto', v_total * b.recargo_acceso));
  end if;
  for be in select * from public.membresia_beneficios where id = any (v_ben) order by orden loop
    if p_plan is null then
      if not be.activo then raise exception 'BENEFICIO_NO_DISPONIBLE'; end if;
      if v_total < be.min_accesos then raise exception 'BENEFICIO_REQUIERE_ACCESOS'; end if;
      if be.grupo is not null and be.grupo = any (v_grupos) then raise exception 'BENEFICIOS_INCOMPATIBLES'; end if;
    end if;
    if be.grupo is not null then v_grupos := v_grupos || be.grupo; end if;
    v_suelto := v_suelto + be.precio;
    v_desglose := v_desglose || jsonb_build_array(jsonb_build_object('concepto', be.nombre, 'monto', be.precio));
    v_lista := v_lista || jsonb_build_array(jsonb_build_object('id', be.id, 'nombre', be.nombre, 'tipo', be.tipo, 'valor', be.valor, 'precio', be.precio));
    if be.tipo = 'descuento' then v_desc := greatest(v_desc, be.valor); end if;
    if be.tipo = 'prioridad' then v_prio := true; end if;
    if be.tipo = 'cumpleanos' then v_cumple := true; end if;
  end loop;
  if p_plan is null and coalesce(array_length(v_ben, 1), 0) <> jsonb_array_length(v_lista) then raise exception 'BENEFICIO_NO_EXISTE'; end if;

  v_precio := case when p_plan is not null then pl.precio else v_suelto end;
  return jsonb_build_object(
    'plan', p_plan, 'nombre', case when p_plan is not null then pl.nombre else 'KRSH Custom' end,
    'accesos', v_acc, 'extra', v_extra, 'accesos_total', v_total,
    'base', v_base, 'base_precio', v_base_precio,
    'beneficios', v_lista, 'descuento', v_desc, 'prioridad', v_prio, 'cumpleanos', v_cumple,
    'precio', v_precio, 'precio_por_partes', v_suelto, 'ahorro', greatest(v_suelto - v_precio, 0),
    'valor_en_experiencias', v_total * coalesce(v_base_precio, 0),
    'desglose', v_desglose, 'vencen', 'Los accesos que no uses vencen al terminar cada mes.',
    'cotizado_at', now());
end $$;

-- Para la app: precio en vivo mientras el cliente configura (si algo no se permite, lo dice)
create or replace function public.cotizar_membresia(p_plan text default null, p_conf jsonb default '{}')
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  return public.krsh_m_cotizar(nullif(p_plan, ''), p_conf);
exception when others then
  return jsonb_build_object('error', sqlerrm);
end $$;

-- =====================================================
--  5. FUNCIONES INTERNAS
-- =====================================================
create or replace function public.krsh_m_evento(
  p_m bigint, p_user uuid, p_tipo text, p_titulo text, p_texto text,
  p_aviso boolean default false, p_datos jsonb default '{}', p_clave text default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_id bigint;
begin
  insert into public.membresia_eventos (membresia_id, user_id, tipo, titulo, texto, aviso, datos, clave, por)
  values (p_m, p_user, p_tipo, p_titulo, p_texto, p_aviso, coalesce(p_datos, '{}'), p_clave, auth.uid())
  on conflict do nothing
  returning id into v_id;
  if v_id is null then return false; end if;
  if p_aviso and p_user is not null then
    begin
      perform public.krsh_avisar(jsonb_build_object('tipo', 'membresia', 'user', p_user,
        'titulo', p_titulo, 'texto', p_texto, 'tag', 'membresia-' || p_tipo));
    exception when others then null;
    end;
  end if;
  return true;
end $$;

-- La membresía que da beneficios HOY (o nada)
create or replace function public.krsh_m_vigente(p_user uuid)
returns public.membresias language sql stable security definer set search_path = public as $$
  select m.* from public.membresias m
  where m.user_id = p_user and m.periodo_fin is not null and (
        (m.estado = 'active'   and m.periodo_fin >= current_date)
     or (m.estado = 'canceled' and m.periodo_fin >= current_date)
     or (m.estado = 'past_due' and coalesce(m.gracia_hasta, m.periodo_fin) >= current_date))
  order by m.created_at desc limit 1;
$$;

-- Crea el ciclo nuevo con sus accesos. Si ese ciclo ya existía, no hace nada (no duplica).
create or replace function public.krsh_m_nuevo_ciclo(p_m bigint, p_desde date, p_pago bigint)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  m public.membresias; c public.membresia_config;
  v_ciclo bigint; v_num int; v_fin date; v_arr int := 0; v_ant bigint; v_acc int; v_extra int;
begin
  select * into m from public.membresias where id = p_m for update;
  select * into c from public.membresia_config where id = 1;
  if m.config_siguiente is not null then
    perform public.krsh_m_evento(m.id, m.user_id, 'cambio_aplicado', 'Tu membresía cambió a ' || (m.config_siguiente->>'nombre'),
      'Desde hoy tienes ' || (m.config_siguiente->>'accesos_total') || ' accesos al mes por ' || to_char((m.config_siguiente->>'precio')::numeric, 'FM$999,999') || '.', true,
      jsonb_build_object('antes', m.config, 'despues', m.config_siguiente), 'ciclo-' || p_desde);
    update public.membresias set config = config_siguiente, config_siguiente = null,
      plan_id = config_siguiente->>'plan', precio = (config_siguiente->>'precio')::numeric,
      accesos_ciclo = (config_siguiente->>'accesos_total')::int
    where id = m.id returning * into m;
  end if;
  v_acc := (m.config->>'accesos')::int; v_extra := coalesce((m.config->>'extra')::int, 0);
  select coalesce(max(numero), 0) + 1, max(id) into v_num, v_ant from public.membresia_ciclos where membresia_id = p_m;
  v_fin := (p_desde + interval '1 month')::date - 1;
  insert into public.membresia_ciclos (membresia_id, numero, inicio, fin, config, accesos, pago_id)
  values (p_m, v_num, p_desde, v_fin, m.config, v_acc + v_extra, p_pago)
  on conflict do nothing returning id into v_ciclo;
  if v_ciclo is null then return null; end if;
  insert into public.membresia_accesos (membresia_id, ciclo_id, user_id, origen, desde, vence)
  select p_m, v_ciclo, m.user_id, 'plan', p_desde, v_fin from generate_series(1, v_acc);
  if v_extra > 0 then
    insert into public.membresia_accesos (membresia_id, ciclo_id, user_id, origen, desde, vence)
    select p_m, v_ciclo, m.user_id, 'extra', p_desde, v_fin from generate_series(1, v_extra);
  end if;
  -- Arrastre (hoy 0 = no se acumulan). Si KRSH lo activa, pasan hasta N accesos al mes siguiente.
  if c.arrastre_max > 0 and v_ant is not null then
    with libres as (
      select id from public.membresia_accesos
      where ciclo_id = v_ant and reserva_id is null and origen <> 'arrastre' order by id limit c.arrastre_max)
    insert into public.membresia_accesos (membresia_id, ciclo_id, user_id, origen, desde, vence)
    select p_m, v_ciclo, m.user_id, 'arrastre', p_desde, v_fin from libres;
    get diagnostics v_arr = row_count;
    update public.membresia_ciclos set arrastrados = v_arr where id = v_ciclo;
  end if;
  update public.membresias set periodo_inicio = p_desde, periodo_fin = v_fin, inicio = coalesce(inicio, p_desde),
    gracia_hasta = null, updated_at = now() where id = p_m;
  return v_ciclo;
end $$;

-- =====================================================
--  6. PAGOS: el ÚNICO camino para activar o renovar
--  Lo llama el webhook del proveedor (clave de servidor) o el staff al cobrar en recepción.
--  El mismo pago dos veces = la segunda no hace nada.
-- =====================================================
create or replace function public.krsh_m_pago(
  p_proveedor text, p_pago_ref text, p_membresia bigint, p_monto numeric,
  p_aprobado boolean, p_metodo text default null, p_datos jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  m public.membresias; c public.membresia_config;
  v_pago bigint; v_desde date; v_ciclo bigint; v_res text; v_precio numeric;
begin
  select * into m from public.membresias where id = p_membresia for update;
  if m.id is null then raise exception 'MEMBRESIA_NO_EXISTE'; end if;
  select * into c from public.membresia_config where id = 1;
  insert into public.membresia_pagos (membresia_id, user_id, proveedor, pago_ref, monto, estado, metodo, datos, registrado_por)
  values (m.id, m.user_id, p_proveedor, p_pago_ref, p_monto, case when p_aprobado then 'aprobado' else 'rechazado' end,
          p_metodo, coalesce(p_datos, '{}'), auth.uid())
  on conflict (proveedor, pago_ref) do nothing
  returning id into v_pago;
  if v_pago is null then return jsonb_build_object('ok', true, 'duplicado', true); end if;

  -- Al renovar con un cambio pedido, se cobra el precio nuevo
  v_precio := coalesce((m.config_siguiente->>'precio')::numeric, m.precio);
  if not p_aprobado then
    v_res := 'fallida';
    if m.estado = 'active' then
      update public.membresias set estado = 'past_due', gracia_hasta = greatest(current_date, periodo_fin) + c.dias_gracia, updated_at = now() where id = m.id;
    end if;
    perform public.krsh_m_evento(m.id, m.user_id, 'pago_fallido', 'No se pudo cobrar tu membresía',
      'Revisa tu forma de pago. Tienes ' || c.dias_gracia || ' días para pagar antes de que se pause.', true,
      jsonb_build_object('pago', v_pago, 'monto', p_monto));
  elsif m.estado = 'pending_payment' then
    if p_monto < m.precio then
      v_res := 'revisar_monto';
    else
      v_ciclo := public.krsh_m_nuevo_ciclo(m.id, current_date, v_pago);
      update public.membresias set estado = 'active', updated_at = now() where id = m.id;
      v_res := 'activada';
      perform public.krsh_m_evento(m.id, m.user_id, 'activada', '¡Bienvenido a ' || (m.config->>'nombre') || '!',
        'Tu pago se confirmó. Ya tienes ' || m.accesos_ciclo || ' accesos para este mes.', true,
        jsonb_build_object('pago', v_pago, 'monto', p_monto, 'ciclo', v_ciclo));
    end if;
  elsif m.estado in ('active', 'past_due') then
    if m.periodo_fin > current_date + 3 then
      if p_proveedor = 'recepcion' then raise exception 'YA_PAGADA'; end if;
      v_res := 'revisar_adelantado';
    elsif p_monto < v_precio then
      v_res := 'revisar_monto';
    else
      v_desde := case when m.periodo_fin >= current_date - c.dias_gracia then m.periodo_fin + 1 else current_date end;
      v_ciclo := public.krsh_m_nuevo_ciclo(m.id, v_desde, v_pago);
      update public.membresias set estado = 'active', updated_at = now() where id = m.id returning * into m;
      v_res := 'renovada';
      perform public.krsh_m_evento(m.id, m.user_id, 'renovada', 'Tu membresía se renovó',
        'Pago confirmado. Tienes ' || m.accesos_ciclo || ' accesos nuevos hasta el ' || to_char(m.periodo_fin, 'DD/MM/YYYY') || '.', true,
        jsonb_build_object('pago', v_pago, 'monto', p_monto, 'ciclo', v_ciclo), 'ciclo-' || v_desde);
    end if;
  else
    if p_proveedor = 'recepcion' then raise exception 'MEMBRESIA_NO_ACTIVA'; end if;
    v_res := 'revisar_estado';
  end if;
  if v_res like 'revisar%' then
    if p_proveedor = 'recepcion' and v_res = 'revisar_monto' then raise exception 'MONTO_INCORRECTO'; end if;
    perform public.krsh_m_evento(m.id, m.user_id, 'pago_revisar', 'Pago por revisar (' || v_res || ')', null, false,
      jsonb_build_object('pago', v_pago, 'monto', p_monto, 'precio', v_precio, 'estado', m.estado));
  end if;
  update public.membresia_pagos set resultado = v_res where id = v_pago;
  return jsonb_build_object('ok', true, 'resultado', v_res, 'pago', v_pago);
end $$;

-- =====================================================
--  7. LO QUE PUEDE HACER EL CLIENTE
-- =====================================================
-- Contratar un plan (p_plan) o KRSH CUSTOM (p_plan = null y p_conf). El precio SIEMPRE lo pone el servidor.
create or replace function public.contratar_membresia(p_plan text, p_conf jsonb, p_terminos boolean, p_renovacion boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare q jsonb; c public.membresia_config; m public.membresias; v_id bigint;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  if not coalesce(p_terminos, false) or not coalesce(p_renovacion, false) then raise exception 'FALTA_CONSENTIMIENTO'; end if;
  q := public.krsh_m_cotizar(nullif(p_plan, ''), coalesce(p_conf, '{}'));
  select * into c from public.membresia_config where id = 1;
  perform pg_advisory_xact_lock(hashtext('membresia:' || auth.uid()));
  select * into m from public.membresias where user_id = auth.uid() and estado in ('pending_payment', 'active', 'past_due', 'suspended');
  if m.id is not null and m.estado <> 'pending_payment' then raise exception 'YA_TIENES_MEMBRESIA'; end if;
  if m.id is not null then
    update public.membresias set plan_id = q->>'plan', config = q, precio = (q->>'precio')::numeric, accesos_ciclo = (q->>'accesos_total')::int,
      terminos_at = now(), renovacion_at = now(), terminos_version = c.terminos_version, updated_at = now()
    where id = m.id returning id into v_id;
  else
    insert into public.membresias (user_id, plan_id, config, precio, accesos_ciclo, terminos_at, renovacion_at, terminos_version)
    values (auth.uid(), q->>'plan', q, (q->>'precio')::numeric, (q->>'accesos_total')::int, now(), now(), c.terminos_version)
    returning id into v_id;
  end if;
  perform public.krsh_m_evento(v_id, auth.uid(), 'solicitada', 'Elegiste ' || (q->>'nombre'),
    'Se activa en cuanto se confirme tu pago de ' || to_char((q->>'precio')::numeric, 'FM$999,999') || '.', true,
    jsonb_build_object('config', q, 'terminos', c.terminos_version, 'renovacion_automatica', true));
  return jsonb_build_object('id', v_id, 'estado', 'pending_payment', 'config', q);
end $$;

-- Pedir un cambio (otro plan o otra configuración CUSTOM). Se aplica en el siguiente ciclo, sin prorrateo.
-- Si pide lo mismo que ya tiene, se quita el cambio pendiente.
create or replace function public.cambiar_membresia(p_plan text, p_conf jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare m public.membresias; q jsonb;
begin
  select * into m from public.membresias where user_id = auth.uid() and estado = 'active' for update;
  if m.id is null then raise exception 'SIN_MEMBRESIA'; end if;
  q := public.krsh_m_cotizar(nullif(p_plan, ''), coalesce(p_conf, '{}'));
  if q->>'nombre' = m.config->>'nombre' and q->'beneficios' = m.config->'beneficios' and q->>'accesos_total' = m.config->>'accesos_total'
     and q->>'base' = m.config->>'base' then
    update public.membresias set config_siguiente = null, updated_at = now() where id = m.id;
    return jsonb_build_object('ok', true, 'sin_cambio', true);
  end if;
  update public.membresias set config_siguiente = q, updated_at = now() where id = m.id;
  perform public.krsh_m_evento(m.id, m.user_id, 'cambio_pedido', 'Cambiarás a ' || (q->>'nombre'),
    'Desde tu próxima renovación (' || to_char(m.periodo_fin + 1, 'DD/MM/YYYY') || ') pagarás ' || to_char((q->>'precio')::numeric, 'FM$999,999') ||
    ' y tendrás ' || (q->>'accesos_total') || ' accesos al mes.', true, jsonb_build_object('antes', m.config, 'despues', q));
  return jsonb_build_object('ok', true, 'desde', m.periodo_fin + 1, 'config', q);
end $$;

create or replace function public.cancelar_membresia()
returns jsonb language plpgsql security definer set search_path = public as $$
declare m public.membresias;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  select * into m from public.membresias where user_id = auth.uid() and estado in ('pending_payment', 'active', 'past_due') for update;
  if m.id is null then raise exception 'SIN_MEMBRESIA'; end if;
  update public.membresias set estado = 'canceled', renovacion_auto = false, cancelada_at = now(), cancelada_por = auth.uid(),
    cancelar_en_proveedor = proveedor_ref is not null, config_siguiente = null, updated_at = now() where id = m.id;
  perform public.krsh_m_evento(m.id, m.user_id, 'cancelada', 'Cancelaste tu membresía',
    case when m.estado = 'active' then 'Ya no se te cobrará. Puedes usar tus accesos hasta el ' || to_char(m.periodo_fin, 'DD/MM/YYYY') || '.'
         else 'Ya no se te cobrará.' end, true);
  return jsonb_build_object('ok', true, 'hasta', case when m.estado = 'active' then m.periodo_fin end);
end $$;

-- Todo lo que ve el cliente en su pantalla de membresía
create or replace function public.mi_membresia()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare m public.membresias;
begin
  if auth.uid() is null then return null; end if;
  select * into m from public.membresias where user_id = auth.uid() order by created_at desc limit 1;
  if m.id is null then return null; end if;
  return jsonb_build_object(
    'id', m.id, 'estado', m.estado, 'plan', m.plan_id, 'config', m.config, 'config_siguiente', m.config_siguiente,
    'vigente', (public.krsh_m_vigente(auth.uid())).id is not null,
    'precio', m.precio, 'accesos_ciclo', m.accesos_ciclo, 'inicio', m.inicio,
    'periodo_inicio', m.periodo_inicio, 'periodo_fin', m.periodo_fin, 'gracia_hasta', m.gracia_hasta,
    'renovacion_auto', m.renovacion_auto, 'cancelada_at', m.cancelada_at,
    'disponibles', (select count(*) from public.membresia_accesos a where a.membresia_id = m.id and a.reserva_id is null and a.vence >= current_date and a.desde <= current_date),
    'usados', (select count(*) from public.membresia_accesos a where a.membresia_id = m.id and a.reserva_id is not null and a.desde = m.periodo_inicio),
    'total', (select count(*) from public.membresia_accesos a where a.membresia_id = m.id and a.desde = m.periodo_inicio),
    'pagos', coalesce((select jsonb_agg(jsonb_build_object('fecha', p.created_at, 'monto', p.monto, 'estado', p.estado, 'proveedor', p.proveedor, 'metodo', p.metodo, 'resultado', p.resultado) order by p.created_at desc)
              from public.membresia_pagos p where p.membresia_id = m.id), '[]'),
    'usos', coalesce((select jsonb_agg(jsonb_build_object('reserva', r.id, 'fecha', r.fecha, 'hora', r.hora, 'paquete', pq.nombre, 'estado', r.estado, 'con_acceso', r.acceso_id is not null,
                  'precio_normal', r.precio_normal, 'valor_acceso', r.valor_acceso, 'upgrade', r.upgrade, 'descuento', r.descuento_monto, 'total', r.total) order by r.fecha desc, r.hora desc)
              from public.reservas r join public.paquetes pq on pq.id = r.paquete_id where r.membresia_id = m.id), '[]'));
end $$;

-- =====================================================
--  8. RESERVAR CON LA MEMBRESÍA
--  Corre antes de guardar la reserva (después de calcular_total: van en orden alfabético).
--  Todo se calcula aquí; lo que mande el navegador se ignora.
-- =====================================================
create or replace function public.m_membresia_reserva()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  m public.membresias; p public.paquetes;
  v_base numeric; v_extras numeric; v_acc bigint; v_desc numeric;
begin
  new.membresia_id := null; new.acceso_id := null; new.valor_acceso := 0; new.upgrade := 0;
  new.descuento_pct := 0; new.descuento_monto := 0;
  select * into p from public.paquetes where id = new.paquete_id;
  new.precio_normal := p.precio;
  if new.user_id is null or new.user_id is distinct from auth.uid() then
    if new.usar_acceso then raise exception 'SIN_MEMBRESIA'; end if;
    return new;
  end if;
  m := public.krsh_m_vigente(new.user_id);
  if m.id is null then
    if new.usar_acceso then raise exception 'SIN_MEMBRESIA'; end if;
    return new;
  end if;
  new.membresia_id := m.id;
  v_extras := coalesce(new.total, 0) - p.precio;

  if new.usar_acceso then
    if not p.acepta_acceso then raise exception 'PAQUETE_SIN_ACCESO'; end if;
    perform pg_advisory_xact_lock(hashtext('acceso:' || new.user_id::text));
    select a.id into v_acc from public.membresia_accesos a
     where a.membresia_id = m.id and a.reserva_id is null
       and a.desde <= current_date and a.vence >= current_date and new.fecha <= a.vence
     order by a.vence, a.id limit 1 for update;
    if v_acc is null then
      if exists (select 1 from public.membresia_accesos a where a.membresia_id = m.id and a.reserva_id is null and a.vence >= current_date) then
        raise exception 'ACCESO_FUERA_DE_CICLO';
      end if;
      raise exception 'SIN_ACCESOS';
    end if;
    -- El acceso vale lo que cuesta HOY la experiencia base que contrató
    select precio into v_base from public.paquetes where nombre = coalesce(m.config->>'base', 'First Break') order by id limit 1;
    new.acceso_id := v_acc;
    new.valor_acceso := least(coalesce(v_base, 0), p.precio);
    new.upgrade := p.precio - new.valor_acceso;
    new.total := new.upgrade + v_extras;          -- sin descuento encima: no se duplican beneficios
  else
    new.usar_acceso := false;
    v_desc := coalesce((m.config->>'descuento')::numeric, 0);
    if v_desc > 0 then
      new.descuento_pct := v_desc;
      new.descuento_monto := round(coalesce(new.total, 0) * v_desc / 100);
      new.total := coalesce(new.total, 0) - new.descuento_monto;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists m_membresia_reserva on public.reservas;
create trigger m_membresia_reserva before insert on public.reservas
  for each row execute function public.m_membresia_reserva();

create or replace function public.m_membresia_reserva_hecha()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.acceso_id is not null then
    update public.membresia_accesos set reserva_id = new.id, usado_at = now()
     where id = new.acceso_id and reserva_id is null;
    if not found then raise exception 'ACCESO_USADO'; end if;
    perform public.krsh_m_evento(new.membresia_id, new.user_id, 'acceso_usado', null, null, false,
      jsonb_build_object('reserva', new.id, 'acceso', new.acceso_id, 'precio_normal', new.precio_normal,
                         'valor_acceso', new.valor_acceso, 'upgrade', new.upgrade, 'total', new.total));
  elsif new.descuento_monto > 0 then
    perform public.krsh_m_evento(new.membresia_id, new.user_id, 'descuento', null, null, false,
      jsonb_build_object('reserva', new.id, 'pct', new.descuento_pct, 'monto', new.descuento_monto, 'total', new.total));
  end if;
  return null;
end $$;
drop trigger if exists m_membresia_reserva_hecha on public.reservas;
create trigger m_membresia_reserva_hecha after insert on public.reservas
  for each row execute function public.m_membresia_reserva_hecha();

-- Cancelar la reserva regresa el acceso (si el mes sigue vigente). Si el staff la reactiva, se vuelve a usar.
create or replace function public.m_membresia_reserva_estado()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_vence date;
begin
  if old.acceso_id is null then return null; end if;
  select vence into v_vence from public.membresia_accesos where id = old.acceso_id;
  if old.estado <> 'cancelada' and new.estado = 'cancelada' then
    if v_vence >= current_date then
      update public.membresia_accesos set reserva_id = null, usado_at = null where id = old.acceso_id and reserva_id = old.id;
      perform public.krsh_m_evento(old.membresia_id, old.user_id, 'acceso_devuelto', 'Te regresamos tu acceso',
        'Cancelaste tu reserva y el acceso vuelve a estar disponible.', true, jsonb_build_object('reserva', old.id));
    end if;
  elsif old.estado = 'cancelada' and new.estado <> 'cancelada' then
    update public.membresia_accesos set reserva_id = old.id, usado_at = now() where id = old.acceso_id and reserva_id is null;
    if not found and not exists (select 1 from public.membresia_accesos where id = old.acceso_id and reserva_id = old.id) then
      raise exception 'ACCESO_USADO';
    end if;
  end if;
  return null;
end $$;
drop trigger if exists m_membresia_reserva_estado on public.reservas;
create trigger m_membresia_reserva_estado after update of estado on public.reservas
  for each row execute function public.m_membresia_reserva_estado();

-- =====================================================
--  9. PANEL DE STAFF
-- =====================================================
create or replace function public.admin_membresias()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.es_admin() then raise exception 'NO_ADMIN'; end if;
  return jsonb_build_object(
    'config', (select to_jsonb(c) from public.membresia_config c where id = 1),
    'tarifas', coalesce((select jsonb_agg(to_jsonb(t) order by t.accesos) from public.membresia_tarifas t), '[]'),
    'bases', coalesce((select jsonb_agg(to_jsonb(b) || jsonb_build_object('precio', (select precio from public.paquetes where nombre = b.paquete order by id limit 1)) order by b.orden) from public.membresia_bases b), '[]'),
    'beneficios', coalesce((select jsonb_agg(to_jsonb(b) order by b.orden) from public.membresia_beneficios b), '[]'),
    'planes', coalesce((select jsonb_agg(to_jsonb(p) || jsonb_build_object('cotizacion', public.cotizar_membresia(p.id, '{}')) order by p.orden) from public.membresia_planes p), '[]'),
    'miembros', coalesce((select jsonb_agg(jsonb_build_object(
        'id', m.id, 'user_id', m.user_id, 'estado', m.estado, 'plan', m.plan_id, 'config', m.config, 'config_siguiente', m.config_siguiente,
        'precio', m.precio, 'inicio', m.inicio, 'periodo_fin', m.periodo_fin, 'gracia_hasta', m.gracia_hasta,
        'renovacion_auto', m.renovacion_auto, 'creada', m.created_at,
        'nombre', coalesce(u.raw_user_meta_data->>'nombre', u.email), 'email', u.email, 'telefono', u.raw_user_meta_data->>'telefono',
        'personaje', u.raw_user_meta_data->'personaje',
        'disponibles', (select count(*) from public.membresia_accesos a where a.membresia_id = m.id and a.reserva_id is null and a.vence >= current_date and a.desde <= current_date),
        'total', (select count(*) from public.membresia_accesos a where a.membresia_id = m.id and a.desde = m.periodo_inicio)
      ) order by (m.estado = 'pending_payment') desc, m.created_at desc)
      from public.membresias m join auth.users u on u.id = m.user_id
      where m.estado <> 'expired' or m.updated_at > now() - interval '60 days'), '[]'),
    'cambios', coalesce((select jsonb_agg(jsonb_build_object('tipo', e.tipo, 'titulo', e.titulo, 'datos', e.datos, 'fecha', e.created_at,
        'por', coalesce((select raw_user_meta_data->>'nombre' from auth.users where id = e.por), 'Sistema')) order by e.created_at desc)
      from (select * from public.membresia_eventos where tipo in ('reglas_editadas', 'plan_editado') order by created_at desc limit 30) e), '[]'),
    'mes', jsonb_build_object(
      'cobrado', (select coalesce(sum(monto), 0) from public.membresia_pagos where estado = 'aprobado' and created_at >= date_trunc('month', now())),
      'accesos_usados', (select count(*) from public.membresia_accesos where usado_at >= date_trunc('month', now())))
  );
end $$;

create or replace function public.admin_membresia_historial(p_id bigint)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.es_admin() then raise exception 'NO_ADMIN'; end if;
  return jsonb_build_object(
    'eventos', coalesce((select jsonb_agg(jsonb_build_object('tipo', e.tipo, 'titulo', e.titulo, 'texto', e.texto, 'datos', e.datos, 'fecha', e.created_at,
                  'por', coalesce((select raw_user_meta_data->>'nombre' from auth.users where id = e.por), case when e.por is null then 'Sistema' end)) order by e.created_at desc)
                from public.membresia_eventos e where e.membresia_id = p_id), '[]'),
    'pagos', coalesce((select jsonb_agg(to_jsonb(p) order by p.created_at desc) from public.membresia_pagos p where p.membresia_id = p_id), '[]'));
end $$;

create or replace function public.admin_membresia(p_id bigint, p_accion text, p_metodo text default 'efectivo', p_nota text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare m public.membresias; v_precio numeric;
begin
  if not public.es_admin() then raise exception 'NO_ADMIN'; end if;
  select * into m from public.membresias where id = p_id for update;
  if m.id is null then raise exception 'MEMBRESIA_NO_EXISTE'; end if;
  if p_accion = 'cobrar' then
    if p_metodo not in ('efectivo', 'tarjeta', 'transferencia') then raise exception 'METODO_INVALIDO'; end if;
    v_precio := case when m.estado = 'pending_payment' then m.precio else coalesce((m.config_siguiente->>'precio')::numeric, m.precio) end;
    return public.krsh_m_pago('recepcion', 'rec-' || m.id || '-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSUS'), m.id, v_precio, true, p_metodo,
                              jsonb_build_object('nota', p_nota));
  elsif p_accion = 'suspender' then
    if m.estado not in ('active', 'past_due') then raise exception 'ESTADO_INVALIDO'; end if;
    update public.membresias set estado = 'suspended', updated_at = now() where id = m.id;
    perform public.krsh_m_evento(m.id, m.user_id, 'suspendida', 'Tu membresía está en pausa',
      coalesce(nullif(p_nota, ''), 'Acércate a recepción para más información.'), true);
  elsif p_accion = 'reactivar' then
    if m.estado <> 'suspended' then raise exception 'ESTADO_INVALIDO'; end if;
    update public.membresias set estado = case when periodo_fin >= current_date then 'active' else 'past_due' end,
      gracia_hasta = case when periodo_fin >= current_date then null else current_date + (select dias_gracia from public.membresia_config where id = 1) end,
      updated_at = now() where id = m.id;
    perform public.krsh_m_evento(m.id, m.user_id, 'reactivada', 'Tu membresía está activa otra vez', 'Ya puedes usar tus beneficios.', true);
  elsif p_accion = 'cancelar' then
    if m.estado in ('canceled', 'expired') then raise exception 'ESTADO_INVALIDO'; end if;
    update public.membresias set estado = 'canceled', renovacion_auto = false, cancelada_at = now(), cancelada_por = auth.uid(),
      cancelar_en_proveedor = proveedor_ref is not null, config_siguiente = null, updated_at = now() where id = m.id;
    perform public.krsh_m_evento(m.id, m.user_id, 'cancelada', 'Tu membresía fue cancelada', coalesce(nullif(p_nota, ''), 'Ya no se te cobrará.'), true);
  else
    raise exception 'ACCION_INVALIDA';
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- Guardar las reglas de KRSH CUSTOM (todo junto). Queda en el historial con el antes y el después.
-- p = {"config": {...}, "tarifas": [{accesos, precio, activo}], "bases": [{paquete, recargo_acceso, activo}],
--      "beneficios": [{id, nombre, descripcion, tipo, valor, precio, grupo, min_accesos, activo}]}
create or replace function public.admin_membresia_reglas(p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare antes jsonb; x jsonb;
begin
  if not public.es_admin() then raise exception 'NO_ADMIN'; end if;
  antes := public.admin_membresias() - 'miembros' - 'cambios' - 'mes' - 'planes';
  if p ? 'config' then
    update public.membresia_config set
      custom_activo = coalesce((p->'config'->>'custom_activo')::boolean, custom_activo),
      min_accesos   = coalesce((p->'config'->>'min_accesos')::int, min_accesos),
      max_accesos   = coalesce((p->'config'->>'max_accesos')::int, max_accesos),
      extra_activo  = coalesce((p->'config'->>'extra_activo')::boolean, extra_activo),
      extra_precio  = coalesce((p->'config'->>'extra_precio')::numeric, extra_precio),
      extra_max     = coalesce((p->'config'->>'extra_max')::int, extra_max),
      dias_gracia   = coalesce((p->'config'->>'dias_gracia')::int, dias_gracia),
      arrastre_max  = coalesce((p->'config'->>'arrastre_max')::int, arrastre_max),
      updated_at    = now()
    where id = 1;
  end if;
  for x in select * from jsonb_array_elements(coalesce(p->'tarifas', '[]')) loop
    if coalesce((x->>'borrar')::boolean, false) then delete from public.membresia_tarifas where accesos = (x->>'accesos')::int;
    else insert into public.membresia_tarifas (accesos, precio, activo) values ((x->>'accesos')::int, (x->>'precio')::numeric, coalesce((x->>'activo')::boolean, true))
         on conflict (accesos) do update set precio = excluded.precio, activo = excluded.activo; end if;
  end loop;
  for x in select * from jsonb_array_elements(coalesce(p->'bases', '[]')) loop
    if not exists (select 1 from public.paquetes where nombre = x->>'paquete') then raise exception 'PAQUETE_NO_EXISTE'; end if;
    insert into public.membresia_bases (paquete, recargo_acceso, activo, orden)
    values (x->>'paquete', coalesce((x->>'recargo_acceso')::numeric, 0), coalesce((x->>'activo')::boolean, false), coalesce((x->>'orden')::int, 9))
    on conflict (paquete) do update set recargo_acceso = excluded.recargo_acceso, activo = excluded.activo;
  end loop;
  for x in select * from jsonb_array_elements(coalesce(p->'beneficios', '[]')) loop
    insert into public.membresia_beneficios (id, nombre, descripcion, tipo, valor, precio, grupo, min_accesos, activo, orden)
    values (x->>'id', x->>'nombre', x->>'descripcion', coalesce(x->>'tipo', 'otro'), coalesce((x->>'valor')::numeric, 0),
            coalesce((x->>'precio')::numeric, 0), nullif(x->>'grupo', ''), coalesce((x->>'min_accesos')::int, 0),
            coalesce((x->>'activo')::boolean, true), coalesce((x->>'orden')::int, 99))
    on conflict (id) do update set nombre = excluded.nombre, descripcion = excluded.descripcion, valor = excluded.valor,
      precio = excluded.precio, grupo = excluded.grupo, min_accesos = excluded.min_accesos, activo = excluded.activo;
  end loop;
  if (select min_accesos > max_accesos from public.membresia_config where id = 1) then raise exception 'LIMITES_INVALIDOS'; end if;
  insert into public.membresia_eventos (tipo, titulo, datos, por)
  values ('reglas_editadas', 'Reglas de KRSH CUSTOM', jsonb_build_object('antes', antes, 'despues', public.admin_membresias() - 'miembros' - 'cambios' - 'mes' - 'planes'), auth.uid());
  return jsonb_build_object('ok', true);
end $$;

-- Editar un plan prediseñado. El precio nuevo aplica a quien contrate desde hoy; los miembros actuales conservan lo que contrataron.
create or replace function public.admin_plan_guardar(p_id text, p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare antes jsonb; despues jsonb;
begin
  if not public.es_admin() then raise exception 'NO_ADMIN'; end if;
  select to_jsonb(x) into antes from public.membresia_planes x where id = p_id;
  if antes is null then raise exception 'PLAN_NO_EXISTE'; end if;
  update public.membresia_planes set
    nombre      = coalesce(nullif(trim(p->>'nombre'), ''), nombre),
    precio      = coalesce((p->>'precio')::numeric, precio),
    accesos     = coalesce((p->>'accesos')::int, accesos),
    base        = coalesce(nullif(p->>'base', ''), base),
    beneficios  = coalesce((select coalesce(array_agg(b), '{}') from jsonb_array_elements_text(p->'beneficios') b), beneficios),
    recomendado = coalesce((p->>'recomendado')::boolean, recomendado),
    activo      = coalesce((p->>'activo')::boolean, activo),
    updated_at  = now()
  where id = p_id returning to_jsonb(membresia_planes.*) into despues;
  if exists (select 1 from jsonb_array_elements_text(despues->'beneficios') b where b not in (select id from public.membresia_beneficios)) then
    raise exception 'BENEFICIO_NO_EXISTE';
  end if;
  if coalesce((p->>'recomendado')::boolean, false) then
    update public.membresia_planes set recomendado = false where id <> p_id;
  end if;
  insert into public.membresia_eventos (tipo, titulo, datos, por)
  values ('plan_editado', 'Plan ' || (despues->>'nombre'), jsonb_build_object('antes', antes, 'despues', despues), auth.uid());
  return despues;
end $$;

-- =====================================================
--  10. REVISIÓN DIARIA (avisos, pagos atrasados y vencimientos)
-- =====================================================
create or replace function public.krsh_membresias_diario()
returns void language plpgsql security definer set search_path = public as $$
declare m record; c public.membresia_config;
begin
  select * into c from public.membresia_config where id = 1;
  for m in select * from public.membresias where estado = 'active' and renovacion_auto and periodo_fin = current_date + 3 loop
    perform public.krsh_m_evento(m.id, m.user_id, 'proxima_renovacion', 'Tu membresía se renueva en 3 días',
      coalesce(m.config_siguiente->>'nombre', m.config->>'nombre') || ' se renueva el ' || to_char(m.periodo_fin + 1, 'DD/MM/YYYY') ||
      ' por ' || to_char(coalesce((m.config_siguiente->>'precio')::numeric, m.precio), 'FM$999,999') || '. Usa tus accesos antes de esa fecha.', true, '{}', m.periodo_fin::text);
  end loop;
  for m in select * from public.membresias where estado = 'canceled' and periodo_fin = current_date + 3 loop
    perform public.krsh_m_evento(m.id, m.user_id, 'proximo_vencimiento', 'Tu membresía termina en 3 días',
      'Tus accesos se pueden usar hasta el ' || to_char(m.periodo_fin, 'DD/MM/YYYY') || '.', true, '{}', m.periodo_fin::text);
  end loop;
  for m in select * from public.membresias where estado = 'active' and periodo_fin < current_date loop
    update public.membresias set estado = 'past_due', gracia_hasta = m.periodo_fin + c.dias_gracia, updated_at = now() where id = m.id;
    perform public.krsh_m_evento(m.id, m.user_id, 'pago_pendiente', 'No hemos recibido tu pago',
      'Tu membresía se pausa el ' || to_char(m.periodo_fin + c.dias_gracia, 'DD/MM/YYYY') || ' si no se confirma el pago.', true, '{}', m.periodo_fin::text);
  end loop;
  for m in select * from public.membresias where estado = 'past_due' and coalesce(gracia_hasta, periodo_fin) < current_date loop
    update public.membresias set estado = 'expired', updated_at = now() where id = m.id;
    perform public.krsh_m_evento(m.id, m.user_id, 'vencida', 'Tu membresía venció', 'Puedes volver a contratarla cuando quieras.', true, '{}', m.periodo_fin::text);
  end loop;
  update public.membresias set estado = 'expired', updated_at = now()
   where estado = 'canceled' and periodo_fin is not null and periodo_fin < current_date;
  update public.membresias set estado = 'canceled', cancelada_at = now(), updated_at = now()
   where estado = 'pending_payment' and created_at < now() - interval '7 days';
  for m in select x.* from public.membresias x join auth.users u on u.id = x.user_id
           where x.estado = 'active' and coalesce((x.config->>'cumpleanos')::boolean, false)
             and u.raw_user_meta_data->>'nacimiento' ~ '^\d{4}-\d{2}-\d{2}'
             and to_char((u.raw_user_meta_data->>'nacimiento')::date, 'MM-DD') = to_char(current_date, 'MM-DD') loop
    perform public.krsh_m_evento(m.id, m.user_id, 'cumpleanos', '¡Feliz cumpleaños!',
      'Tu beneficio de cumpleaños te espera. Pídelo en recepción.', true, '{}', extract(year from current_date)::text);
  end loop;
end $$;

-- Todos los días a las 9:00 AM hora de México (15:00 UTC)
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('krsh-membresias') where exists (select 1 from cron.job where jobname = 'krsh-membresias');
    perform cron.schedule('krsh-membresias', '0 15 * * *', 'select public.krsh_membresias_diario()');
  end if;
end $$;

-- =====================================================
--  11. PERMISOS DE LAS FUNCIONES
-- =====================================================
revoke all on function public.krsh_m_cotizar(text, jsonb) from public, anon, authenticated;
revoke all on function public.krsh_m_evento(bigint, uuid, text, text, text, boolean, jsonb, text) from public, anon, authenticated;
revoke all on function public.krsh_m_vigente(uuid) from public, anon, authenticated;
revoke all on function public.krsh_m_nuevo_ciclo(bigint, date, bigint) from public, anon, authenticated;
revoke all on function public.krsh_m_pago(text, text, bigint, numeric, boolean, text, jsonb) from public, anon, authenticated;
revoke all on function public.krsh_membresias_diario() from public, anon, authenticated;
revoke all on function public.m_membresia_reserva() from public, anon, authenticated;
revoke all on function public.m_membresia_reserva_hecha() from public, anon, authenticated;
revoke all on function public.m_membresia_reserva_estado() from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.krsh_m_pago(text, text, bigint, numeric, boolean, text, jsonb) to service_role;
  end if;
end $$;
revoke all on function public.cotizar_membresia(text, jsonb) from public;
revoke all on function public.contratar_membresia(text, jsonb, boolean, boolean) from public, anon;
revoke all on function public.cambiar_membresia(text, jsonb) from public, anon;
revoke all on function public.cancelar_membresia() from public, anon;
revoke all on function public.mi_membresia() from public, anon;
revoke all on function public.admin_membresias() from public, anon;
revoke all on function public.admin_membresia_historial(bigint) from public, anon;
revoke all on function public.admin_membresia(bigint, text, text, text) from public, anon;
revoke all on function public.admin_membresia_reglas(jsonb) from public, anon;
revoke all on function public.admin_plan_guardar(text, jsonb) from public, anon;
grant execute on function public.cotizar_membresia(text, jsonb) to anon, authenticated;
grant execute on function public.contratar_membresia(text, jsonb, boolean, boolean), public.cambiar_membresia(text, jsonb),
  public.cancelar_membresia(), public.mi_membresia(), public.admin_membresias(), public.admin_membresia_historial(bigint),
  public.admin_membresia(bigint, text, text, text), public.admin_membresia_reglas(jsonb), public.admin_plan_guardar(text, jsonb)
  to authenticated;

-- Revisa: deben salir los 3 planes con su precio y cuánto saldrían por partes
select p.nombre, p.precio, (public.cotizar_membresia(p.id, '{}')->>'precio_por_partes') as por_partes
from public.membresia_planes p order by p.orden;
