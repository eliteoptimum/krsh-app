-- =====================================================
--  KRSH Rage Room - tablas para Supabase  (versión 4 · con la app)
--  Copia TODO este archivo, pégalo en Supabase > SQL Editor
--  y presiona "Run". Se puede correr más de una vez sin problema
--  (si ya lo habías corrido antes, esto solo agrega lo nuevo).
-- =====================================================

-- ---------- Tabla de PLANES / PAQUETES (lo que se ve en la página) ----------
create table if not exists public.paquetes (
  id            bigint generated always as identity primary key,
  nombre        text    not null,
  descripcion   text,
  precio        numeric not null,
  duracion_min  int     not null default 30,
  max_personas  int     not null default 1,
  incluye       text[]  not null default '{}',
  destacado     boolean not null default false,
  orden         int     not null default 0,
  activo        boolean not null default true,
  created_at    timestamptz not null default now()
);

-- ---------- Tabla de RESERVAS (lo que llega del formulario) ----------
create table if not exists public.reservas (
  id           bigint generated always as identity primary key,
  created_at   timestamptz not null default now(),
  nombre       text not null check (char_length(nombre) between 1 and 100),
  telefono     text not null check (char_length(telefono) between 7 and 20),
  email        text check (email is null or char_length(email) <= 120),
  paquete_id   bigint not null references public.paquetes(id),
  fecha        date not null check (fecha >= current_date - 1),
  hora         text not null check (char_length(hora) <= 5),
  personas     int  not null check (personas between 1 and 10),
  comentarios  text check (comentarios is null or char_length(comentarios) <= 500),
  estado       text not null default 'pendiente'
);

-- Nuevo: a qué cuenta pertenece la reserva (vacío si reservó sin cuenta)
alter table public.reservas
  add column if not exists user_id uuid default auth.uid() references auth.users(id) on delete set null;

-- ---------- AJUSTES: cuántas salas tienes ----------
-- Si tienes 2 cuartos, cambia "salas" a 2 y se podrán hacer 2 reservas por horario.
create table if not exists public.ajustes (
  id     int primary key default 1 check (id = 1),
  salas  int not null default 1 check (salas >= 1)
);
insert into public.ajustes (id, salas) values (1, 1) on conflict (id) do nothing;
alter table public.ajustes enable row level security;

-- ---------- DISPONIBILIDAD ----------
-- Devuelve SOLO las horas que ya están llenas en un día (sin nombres ni teléfonos).
create or replace function public.horarios_ocupados(dia date)
returns table (hora text)
language sql
stable
security definer
set search_path = public
as $$
  select r.hora
  from public.reservas r
  where r.fecha = dia and r.estado <> 'cancelada'
  group by r.hora
  having count(*) >= (select salas from public.ajustes where id = 1);
$$;
revoke all on function public.horarios_ocupados(date) from public;
grant execute on function public.horarios_ocupados(date) to anon, authenticated;

-- Evita reservas dobles: si el horario ya está lleno, no deja guardar.
create or replace function public.revisar_cupo()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- candado por fecha+hora para que dos personas no ganen el mismo lugar al mismo tiempo
  perform pg_advisory_xact_lock(hashtext(new.fecha::text || ' ' || new.hora));
  if new.estado <> 'cancelada' and (
       select count(*) from public.reservas r
       where r.fecha = new.fecha and r.hora = new.hora
         and r.estado <> 'cancelada' and r.id is distinct from new.id
     ) >= (select salas from public.ajustes where id = 1) then
    raise exception 'HORARIO_OCUPADO';
  end if;
  return new;
end;
$$;

drop trigger if exists revisar_cupo on public.reservas;
create trigger revisar_cupo
  before insert or update of fecha, hora, estado on public.reservas
  for each row execute function public.revisar_cupo();

-- ---------- Seguridad (RLS) ----------
-- El público puede: ver planes activos, checar horarios ocupados y crear reservas.
-- Una persona con cuenta además puede ver SUS PROPIAS reservas.
-- Nadie puede ver las reservas de otros, ni cambiar o borrar nada.
alter table public.paquetes enable row level security;
alter table public.reservas enable row level security;

drop policy if exists "publico ve paquetes activos" on public.paquetes;
create policy "publico ve paquetes activos"
  on public.paquetes for select
  to anon, authenticated
  using (activo = true);

drop policy if exists "publico crea reservas" on public.reservas;
create policy "publico crea reservas"
  on public.reservas for insert
  to anon, authenticated
  with check (estado = 'pendiente' and (user_id is null or user_id = auth.uid()));

drop policy if exists "cada quien ve sus reservas" on public.reservas;
create policy "cada quien ve sus reservas"
  on public.reservas for select
  to authenticated
  using (user_id = auth.uid());

grant select on public.paquetes to anon, authenticated;
grant insert on public.reservas to anon, authenticated;
grant select on public.reservas to authenticated;

-- ---------- Columnas nuevas de los planes (versión 3) ----------
alter table public.paquetes add column if not exists etiqueta text;        -- ej. "Experiencia premium"
alter table public.paquetes add column if not exists duracion_total text;  -- ej. "35–40 min"
alter table public.paquetes add column if not exists imagen text;          -- ej. "img/plan-1.jpg" o un link https://...

-- ---------- Los 5 planes de KRSH ----------
-- Oculta los planes de ejemplo viejos (no se borran por si ya tienen reservas)
update public.paquetes set activo = false
where nombre in ('Desahogo Rápido', 'Furia Total', 'Apocalipsis');

insert into public.paquetes (nombre, precio, duracion_min, max_personas, incluye, destacado, orden, etiqueta, duracion_total, imagen, descripcion)
select v.* from (values
  ('First Break',       799, 15, 1,
     array['8–10 objetos entre vidrio, cerámica y artículos pequeños','Equipo de protección completo','Música a elección'],
     false, 1, null::text, '35–40 min', 'img/plan-1.jpg', null::text),
  ('Double Damage',    1299, 20, 2,
     array['14–18 objetos','Mezcla de vidrio, cerámica y objetos pequeños','Equipo de protección completo'],
     false, 2, null, '40–45 min', 'img/plan-2.jpg', null),
  ('Total Chaos',      1799, 25, 3,
     array['20–25 objetos','Incluye piezas de mobiliario pequeño','Equipo de protección completo'],
     false, 3, null, '45–50 min', 'img/plan-3.jpg', null),
  ('Full Destruction', 2299, 25, 4,
     array['25–30 objetos','Selección de objetos especiales y mobiliario pequeño','Equipo de protección completo'],
     false, 4, null, '45–50 min', 'img/plan-4.jpg', null),
  ('The VIP Room',     2699, 30, 4,
     array['30–35 objetos seleccionados','Ambientación y música personalizada','Video corto de la experiencia'],
     false, 5, 'Experiencia premium', null, 'img/plan-5.jpg', null)
) as v(nombre, precio, duracion_min, max_personas, incluye, destacado, orden, etiqueta, duracion_total, imagen, descripcion)
where not exists (select 1 from public.paquetes p where p.nombre = v.nombre)
order by v.orden;

-- =====================================================
--  VERSIÓN 4 · LA APP (salas, extras, avisos, reservas por sala)
-- =====================================================

-- ---------- SALAS ----------
-- Para agregar una sala nueva: Table Editor > salas > Insert row.
create table if not exists public.salas (
  id         bigint generated always as identity primary key,
  nombre     text    not null,
  capacidad  int     not null default 4,
  orden      int     not null default 0,
  activa     boolean not null default true
);
insert into public.salas (nombre, capacidad, orden)
select v.* from (values ('Sala 1', 4, 1), ('Sala 2', 4, 2), ('Sala 3', 4, 3), ('Sala 4', 4, 4))
  as v(nombre, capacidad, orden)
where not exists (select 1 from public.salas s where s.nombre = v.nombre)
order by v.orden;

alter table public.salas enable row level security;
drop policy if exists "publico ve salas" on public.salas;
create policy "publico ve salas" on public.salas for select to anon, authenticated using (activa = true);
grant select on public.salas to anon, authenticated;

-- ---------- EXTRAS ----------
-- icono: reloj, persona, caja, botella, teclado, chip, estrella, tele, pincel
create table if not exists public.extras (
  id          bigint generated always as identity primary key,
  nombre      text    not null,
  precio      numeric not null,
  precio_max  numeric,                 -- si tiene rango (ej. televisión $350–$500)
  icono       text    not null default 'caja',
  grupo       text    not null default 'Más cosas para romper',
  objetos     int     not null default 0,   -- cuántos objetos agrega (para los logros)
  minutos     int     not null default 0,   -- cuántos minutos agrega
  personas    int     not null default 0,   -- 1 = es "persona adicional"
  orden       int     not null default 0,
  activo      boolean not null default true
);
insert into public.extras (nombre, precio, precio_max, icono, grupo, objetos, minutos, personas, orden)
select v.* from (values
  ('10 minutos adicionales',                 200, null::numeric, 'reloj',    'Tiempo y personas',     0, 10, 0, 1),
  ('Persona adicional',                      200, null,          'persona',  'Tiempo y personas',     0,  0, 1, 2),
  ('5 objetos extra',                        180, null,          'caja',     'Más cosas para romper', 5,  0, 0, 3),
  ('10 objetos de vidrio',                   100, null,          'botella',  'Más cosas para romper',10,  0, 0, 4),
  ('Electrónico pequeño',                    150, null,          'teclado',  'Más cosas para romper', 1,  0, 0, 5),
  ('Paquete de electrónicos seleccionados',  350, null,          'chip',     'Más cosas para romper', 3,  0, 0, 6),
  ('Objeto especial',                        200, null,          'estrella', 'Más cosas para romper', 1,  0, 0, 7),
  ('Televisión',                             350, 500,           'tele',     'Más cosas para romper', 1,  0, 0, 8),
  ('Sesión de pintura',                      250, null,          'pincel',   'Experiencias',          0,  0, 0, 9)
) as v(nombre, precio, precio_max, icono, grupo, objetos, minutos, personas, orden)
where not exists (select 1 from public.extras e where e.nombre = v.nombre)
order by v.orden;

alter table public.extras enable row level security;
drop policy if exists "publico ve extras" on public.extras;
create policy "publico ve extras" on public.extras for select to anon, authenticated using (activo = true);
grant select on public.extras to anon, authenticated;

-- ---------- AVISOS (promociones que tú publicas) ----------
create table if not exists public.avisos (
  id          bigint generated always as identity primary key,
  titulo      text not null,
  texto       text,
  activo      boolean not null default true,
  created_at  timestamptz not null default now()
);
alter table public.avisos enable row level security;
drop policy if exists "publico ve avisos" on public.avisos;
create policy "publico ve avisos" on public.avisos for select to anon, authenticated using (activo = true);
grant select on public.avisos to anon, authenticated;

-- ---------- Objetos por paquete (para los logros) ----------
alter table public.paquetes add column if not exists objetos int not null default 0;
update public.paquetes set objetos = 9  where nombre = 'First Break'      and objetos = 0;
update public.paquetes set objetos = 16 where nombre = 'Double Damage'    and objetos = 0;
update public.paquetes set objetos = 22 where nombre = 'Total Chaos'      and objetos = 0;
update public.paquetes set objetos = 27 where nombre = 'Full Destruction' and objetos = 0;
update public.paquetes set objetos = 32 where nombre = 'The VIP Room'     and objetos = 0;

-- ---------- Columnas nuevas de reservas ----------
alter table public.reservas add column if not exists sala_id      bigint references public.salas(id);
alter table public.reservas add column if not exists acompanantes text[] not null default '{}';
alter table public.reservas add column if not exists extras       jsonb  not null default '[]';
alter table public.reservas add column if not exists total        numeric;

-- Les asigna sala a las reservas que ya existían
do $$
declare r record;
begin
  for r in select id, fecha, hora from public.reservas
           where sala_id is null and estado <> 'cancelada' order by id loop
    update public.reservas set sala_id = (
      select s.id from public.salas s
      where s.activa and not exists (
        select 1 from public.reservas x
        where x.fecha = r.fecha and x.hora = r.hora and x.sala_id = s.id and x.estado <> 'cancelada')
      order by s.orden, s.id limit 1)
    where id = r.id;
  end loop;
end $$;

-- ---------- Evita reservas dobles POR SALA ----------
-- Si la reserva no trae sala (la hicieron desde la página), se le asigna la primera libre.
create or replace function public.revisar_cupo()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.fecha::text || ' ' || new.hora));
  if new.estado = 'cancelada' then
    return new;
  end if;
  if new.sala_id is null then
    select s.id into new.sala_id
    from public.salas s
    where s.activa and not exists (
      select 1 from public.reservas r
      where r.fecha = new.fecha and r.hora = new.hora and r.sala_id = s.id
        and r.estado <> 'cancelada' and r.id is distinct from new.id)
    order by s.orden, s.id
    limit 1;
    if new.sala_id is null then
      raise exception 'HORARIO_OCUPADO';
    end if;
  elsif exists (
      select 1 from public.reservas r
      where r.fecha = new.fecha and r.hora = new.hora and r.sala_id = new.sala_id
        and r.estado <> 'cancelada' and r.id is distinct from new.id) then
    raise exception 'HORARIO_OCUPADO';
  end if;
  return new;
end;
$$;

drop trigger if exists revisar_cupo on public.reservas;
create trigger revisar_cupo
  before insert or update of fecha, hora, estado, sala_id on public.reservas
  for each row execute function public.revisar_cupo();

-- ---------- El total lo calcula la base de datos (nadie puede cambiar precios) ----------
create or replace function public.calcular_total()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base   numeric;
  suma   numeric := 0;
  limpio jsonb := '[]'::jsonb;
  e      jsonb;
  q      int;
  ex     public.extras%rowtype;
begin
  select precio into base from public.paquetes where id = new.paquete_id;
  if new.extras is null or jsonb_typeof(new.extras) <> 'array' then
    new.extras := '[]'::jsonb;
  end if;
  for e in select * from jsonb_array_elements(new.extras) loop
    q := greatest(0, least(20, coalesce((e->>'cantidad')::int, 0)));
    continue when q = 0;
    select * into ex from public.extras where id = (e->>'id')::bigint and activo;
    if not found then
      raise exception 'EXTRA_INVALIDO';
    end if;
    suma := suma + ex.precio * q;
    limpio := limpio || jsonb_build_array(jsonb_build_object(
      'id', ex.id, 'nombre', ex.nombre, 'cantidad', q, 'precio', ex.precio,
      'icono', ex.icono, 'objetos', ex.objetos, 'minutos', ex.minutos));
  end loop;
  new.extras := limpio;
  new.total := coalesce(base, 0) + suma;
  return new;
end;
$$;

drop trigger if exists calcular_total on public.reservas;
create trigger calcular_total
  before insert on public.reservas
  for each row execute function public.calcular_total();

-- ---------- Ocupación de salas (para "en vivo" y para elegir sala) ----------
-- Solo dice qué sala está ocupada y a qué hora. Nunca nombres ni teléfonos.
create or replace function public.ocupacion(desde date, hasta date)
returns table (fecha date, hora text, sala_id bigint)
language sql
stable
security definer
set search_path = public
as $$
  select r.fecha, r.hora, r.sala_id
  from public.reservas r
  where r.fecha between desde and least(hasta, desde + 31)
    and r.estado <> 'cancelada' and r.sala_id is not null;
$$;
revoke all on function public.ocupacion(date, date) from public;
grant execute on function public.ocupacion(date, date) to anon, authenticated;

-- Un horario está lleno cuando TODAS las salas están ocupadas
create or replace function public.horarios_ocupados(dia date)
returns table (hora text)
language sql
stable
security definer
set search_path = public
as $$
  select r.hora
  from public.reservas r
  where r.fecha = dia and r.estado <> 'cancelada'
  group by r.hora
  having count(*) >= (select count(*) from public.salas where activa);
$$;

-- ---------- Cada quien puede CANCELAR su propia reserva (y nada más) ----------
drop policy if exists "cada quien cancela sus reservas" on public.reservas;
create policy "cada quien cancela sus reservas"
  on public.reservas for update
  to authenticated
  using (user_id = auth.uid() and estado <> 'cancelada')
  with check (user_id = auth.uid() and estado = 'cancelada');
revoke update on public.reservas from anon, authenticated;
grant update (estado) on public.reservas to authenticated;
