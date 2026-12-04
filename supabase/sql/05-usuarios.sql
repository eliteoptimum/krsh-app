-- =====================================================
--  KRSH · Usuarios, monedas y recompensas (versión 2.0.11)
--  Pégalo en Supabase -> SQL Editor -> Run.
--  Necesita que ya hayas corrido supabase-admin.sql.
--  Se puede correr más de una vez sin problema.
-- =====================================================

-- ---------- 1. Movimientos de monedas ----------
-- Cada vez que el staff da o quita monedas se guarda una fila aquí.
-- Las monedas de una persona = 1 por cada $20 de sus sesiones + la suma de estos movimientos.
create table if not exists public.monedas_movimientos (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  cantidad   integer not null check (cantidad <> 0),
  motivo     text check (char_length(motivo) <= 120),
  admin_id   uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.monedas_movimientos add column if not exists tipo text not null default 'staff';   -- staff | canje | devolucion
alter table public.monedas_movimientos add column if not exists reserva_id bigint references public.reservas(id) on delete set null;
create index if not exists monedas_movimientos_user on public.monedas_movimientos(user_id, created_at desc);
alter table public.monedas_movimientos enable row level security;

-- Cada cliente ve solo sus movimientos; los admins ven todos.
drop policy if exists "veo mis monedas" on public.monedas_movimientos;
create policy "veo mis monedas"
  on public.monedas_movimientos for select to authenticated
  using (user_id = auth.uid() or public.es_admin());
-- Nadie puede escribir directo (solo con la función de abajo).
revoke insert, update, delete on public.monedas_movimientos from anon, authenticated;
grant select on public.monedas_movimientos to authenticated;

-- ---------- 2. Cálculo de monedas ----------
-- Sesiones terminadas (no canceladas y que ya pasaron, hora de México).
create or replace function public.krsh_monedas_de(p_user uuid)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select (
    coalesce((
      select sum(floor(r.total / 20))::int
      from public.reservas r
      where r.user_id = p_user
        and r.estado <> 'cancelada'
        and (r.fecha + r.hora::time + interval '50 minutes') <= (now() at time zone 'America/Mexico_City')
    ), 0)
    + coalesce((select sum(m.cantidad)::int from public.monedas_movimientos m where m.user_id = p_user), 0)
  );
$$;
revoke all on function public.krsh_monedas_de(uuid) from public, anon, authenticated;

-- ---------- 3. Lista de usuarios para el panel ----------
drop function if exists public.admin_usuarios();
create or replace function public.admin_usuarios()
returns table (
  id            uuid,
  email         text,
  nombre        text,
  telefono      text,
  nacimiento    text,
  personaje     jsonb,
  creado        timestamptz,
  ultimo_acceso timestamptz,
  sesiones      integer,
  proximas      integer,
  gastado       numeric,
  monedas       integer,
  ajuste        integer,
  es_admin      boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.es_admin() then
    raise exception 'NO_ADMIN';
  end if;
  return query
  with hechas as (
    select r.user_id,
           count(*)::int as n,
           coalesce(sum(r.total), 0) as total,
           coalesce(sum(floor(r.total / 20)), 0)::int as ganadas
    from public.reservas r
    where r.user_id is not null
      and r.estado <> 'cancelada'
      and (r.fecha + r.hora::time + interval '50 minutes') <= (now() at time zone 'America/Mexico_City')
    group by r.user_id
  ),
  futuras as (
    select r.user_id, count(*)::int as n
    from public.reservas r
    where r.user_id is not null
      and r.estado <> 'cancelada'
      and (r.fecha + r.hora::time + interval '50 minutes') > (now() at time zone 'America/Mexico_City')
    group by r.user_id
  ),
  mov as (
    select m.user_id, sum(m.cantidad)::int as n
    from public.monedas_movimientos m
    group by m.user_id
  )
  select u.id,
         u.email::text,
         (u.raw_user_meta_data->>'nombre')::text,
         (u.raw_user_meta_data->>'telefono')::text,
         (u.raw_user_meta_data->>'nacimiento')::text,
         (u.raw_user_meta_data->'personaje'),
         u.created_at,
         u.last_sign_in_at,
         coalesce(h.n, 0),
         coalesce(f.n, 0),
         coalesce(h.total, 0),
         (coalesce(h.ganadas, 0) + coalesce(m.n, 0)),
         coalesce(m.n, 0),
         exists (select 1 from public.admins a where a.user_id = u.id)
  from auth.users u
  left join hechas  h on h.user_id = u.id
  left join futuras f on f.user_id = u.id
  left join mov     m on m.user_id = u.id
  order by u.created_at desc;
end;
$$;
revoke all on function public.admin_usuarios() from public, anon;
grant execute on function public.admin_usuarios() to authenticated;

-- ---------- 4. Dar o quitar monedas (solo admin) ----------
-- p_cantidad positivo = dar, negativo = quitar. Regresa las monedas nuevas.
create or replace function public.admin_monedas(
  p_user     uuid,
  p_cantidad integer,
  p_motivo   text default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  actuales integer;
begin
  if not public.es_admin() then
    raise exception 'NO_ADMIN';
  end if;
  if p_cantidad is null or p_cantidad = 0 or abs(p_cantidad) > 100000 then
    raise exception 'CANTIDAD_INVALIDA';
  end if;
  if not exists (select 1 from auth.users where id = p_user) then
    raise exception 'NO_EXISTE';
  end if;
  actuales := public.krsh_monedas_de(p_user);
  if actuales + p_cantidad < 0 then
    raise exception 'SALDO_NEGATIVO';
  end if;
  insert into public.monedas_movimientos (user_id, cantidad, motivo, admin_id, tipo)
  values (p_user, p_cantidad, nullif(trim(left(coalesce(p_motivo, ''), 120)), ''), auth.uid(), 'staff');
  return actuales + p_cantidad;
end;
$$;
revoke all on function public.admin_monedas(uuid, integer, text) from public, anon;
grant execute on function public.admin_monedas(uuid, integer, text) to authenticated;

-- =====================================================
--  5. RECOMPENSAS: cambiar monedas por objetos al reservar
-- =====================================================
-- Precio en monedas de cada extra. Si está vacío, ese extra NO se puede canjear.
-- Puedes cambiar estos números cuando quieras en Supabase -> Table Editor -> extras -> columna "monedas".
alter table public.extras add column if not exists monedas integer check (monedas is null or monedas > 0);
update public.extras set monedas = ceil(precio / 2)::int
  where monedas is null and objetos > 0;

-- Lo que la persona canjeó en cada reserva
alter table public.reservas add column if not exists canjes jsonb not null default '[]'::jsonb;
alter table public.reservas add column if not exists monedas_usadas integer not null default 0;

-- Antes de guardar la reserva: revisa que le alcancen las monedas y calcula el costo real
create or replace function public.revisar_canjes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  limpio jsonb := '[]'::jsonb;
  e      jsonb;
  q      int;
  ex     public.extras%rowtype;
  costo  int := 0;
begin
  if new.canjes is null or jsonb_typeof(new.canjes) <> 'array' then
    new.canjes := '[]'::jsonb;
  end if;
  for e in select * from jsonb_array_elements(new.canjes) loop
    q := greatest(0, least(20, coalesce((e->>'cantidad')::int, 0)));
    continue when q = 0;
    select * into ex from public.extras where id = (e->>'id')::bigint and activo and monedas is not null;
    if not found then
      raise exception 'RECOMPENSA_INVALIDA';
    end if;
    costo := costo + ex.monedas * q;
    limpio := limpio || jsonb_build_array(jsonb_build_object(
      'id', ex.id, 'nombre', ex.nombre, 'cantidad', q, 'monedas', ex.monedas,
      'icono', ex.icono, 'objetos', ex.objetos, 'minutos', ex.minutos));
  end loop;
  new.canjes := limpio;
  new.monedas_usadas := costo;
  if costo > 0 then
    if new.user_id is null or new.user_id <> auth.uid() then
      raise exception 'RECOMPENSA_SIN_CUENTA';
    end if;
    -- Evita que dos reservas al mismo tiempo gasten las mismas monedas
    perform pg_advisory_xact_lock(hashtext('monedas:' || new.user_id::text));
    if public.krsh_monedas_de(new.user_id) < costo then
      raise exception 'MONEDAS_INSUFICIENTES';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists revisar_canjes on public.reservas;
create trigger revisar_canjes
  before insert on public.reservas
  for each row execute function public.revisar_canjes();

-- Ya guardada la reserva: descuenta las monedas
create or replace function public.descontar_canjes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.monedas_usadas > 0 then
    insert into public.monedas_movimientos (user_id, cantidad, motivo, tipo, reserva_id)
    values (new.user_id, -new.monedas_usadas,
            'Canje: ' || (select string_agg((c->>'nombre') || ' x' || (c->>'cantidad'), ', ') from jsonb_array_elements(new.canjes) c),
            'canje', new.id);
  end if;
  return null;
end;
$$;
drop trigger if exists descontar_canjes on public.reservas;
create trigger descontar_canjes
  after insert on public.reservas
  for each row execute function public.descontar_canjes();

-- Si se cancela la reserva, se regresan las monedas (y si el staff la reactiva, se vuelven a descontar)
create or replace function public.devolver_canjes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.monedas_usadas > 0 and old.user_id is not null then
    if old.estado <> 'cancelada' and new.estado = 'cancelada' then
      insert into public.monedas_movimientos (user_id, cantidad, motivo, tipo, reserva_id)
      values (old.user_id, old.monedas_usadas, 'Devolución por cancelar la reserva', 'devolucion', old.id);
    elsif old.estado = 'cancelada' and new.estado <> 'cancelada' then
      insert into public.monedas_movimientos (user_id, cantidad, motivo, tipo, reserva_id)
      values (old.user_id, -old.monedas_usadas, 'Canje otra vez: reserva reactivada', 'canje', old.id);
    end if;
  end if;
  return null;
end;
$$;
drop trigger if exists devolver_canjes on public.reservas;
create trigger devolver_canjes
  after update of estado on public.reservas
  for each row execute function public.devolver_canjes();

-- Las funciones internas no se pueden llamar desde la página
revoke all on function public.revisar_canjes() from public, anon, authenticated;
revoke all on function public.descontar_canjes() from public, anon, authenticated;
revoke all on function public.devolver_canjes() from public, anon, authenticated;

-- =====================================================
--  6. ESTADÍSTICAS DEL MES (panel de staff)
-- =====================================================
-- Fechas de alta de las cuentas (solo admin). Con esto el panel arma las gráficas.
create or replace function public.admin_altas(desde date, hasta date)
returns table (fecha date)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.es_admin() then
    raise exception 'NO_ADMIN';
  end if;
  return query
    select (u.created_at at time zone 'America/Mexico_City')::date
    from auth.users u
    where (u.created_at at time zone 'America/Mexico_City')::date between desde and hasta;
end;
$$;
revoke all on function public.admin_altas(date, date) from public, anon;
grant execute on function public.admin_altas(date, date) to authenticated;
