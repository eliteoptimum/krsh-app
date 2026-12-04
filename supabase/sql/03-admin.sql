-- =====================================================
--  KRSH · Panel de administrador (staff)
--  Pégalo en Supabase -> SQL Editor -> Run.
--  Se puede correr más de una vez sin problema.
-- =====================================================

-- ---------- 1. Lista de administradores ----------
-- Solo las cuentas que estén aquí pueden usar admin.html.
create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
-- Nadie puede leer ni cambiar esta tabla desde la página (solo tú desde Supabase).
revoke all on public.admins from anon, authenticated;

-- ¿La persona que está usando la página es admin?
create or replace function public.es_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.es_admin() from public;
grant execute on function public.es_admin() to authenticated;

-- ---------- 2. Columnas de cobro ----------
alter table public.reservas add column if not exists pagado      boolean not null default false;
alter table public.reservas add column if not exists pagado_at   timestamptz;
alter table public.reservas add column if not exists metodo_pago text;

-- La regla "la fecha no puede ser pasada" ahora solo aplica al CREAR la reserva.
-- (Antes también bloqueaba cobrar o cambiar reservas de días anteriores.)
alter table public.reservas drop constraint if exists reservas_fecha_check;
create or replace function public.revisar_fecha()
returns trigger
language plpgsql
as $$
begin
  if new.fecha < current_date - 1 then
    raise exception 'FECHA_INVALIDA';
  end if;
  return new;
end;
$$;
drop trigger if exists revisar_fecha on public.reservas;
create trigger revisar_fecha
  before insert on public.reservas
  for each row execute function public.revisar_fecha();

-- ---------- 3. Los admins pueden VER todas las reservas ----------
drop policy if exists "admins ven todas las reservas" on public.reservas;
create policy "admins ven todas las reservas"
  on public.reservas for select
  to authenticated
  using (public.es_admin());

-- Los admins también ven paquetes y extras aunque estén ocultos
drop policy if exists "admins ven todos los paquetes" on public.paquetes;
create policy "admins ven todos los paquetes"
  on public.paquetes for select to authenticated using (public.es_admin());
drop policy if exists "admins ven todas las salas" on public.salas;
create policy "admins ven todas las salas"
  on public.salas for select to authenticated using (public.es_admin());

-- ---------- 4. Cambios que solo un admin puede hacer ----------
-- Asignar sala, marcar pagado / quitar pago, cancelar o reactivar.
-- Se hace con esta función para que los clientes NO puedan marcarse como pagados.
create or replace function public.admin_cambiar_reserva(
  p_id      bigint,
  p_sala    bigint  default null,
  p_pagado  boolean default null,
  p_metodo  text    default null,
  p_estado  text    default null
)
returns public.reservas
language plpgsql
security definer
set search_path = public
as $$
declare
  r public.reservas;
begin
  if not public.es_admin() then
    raise exception 'NO_ADMIN';
  end if;
  if p_estado is not null and p_estado not in ('pendiente', 'confirmada', 'cancelada') then
    raise exception 'ESTADO_INVALIDO';
  end if;
  if p_metodo is not null and p_metodo not in ('efectivo', 'tarjeta', 'transferencia') then
    raise exception 'METODO_INVALIDO';
  end if;

  update public.reservas set
    sala_id     = coalesce(p_sala, sala_id),
    estado      = case
                    when p_estado is not null then p_estado
                    when p_pagado is true and estado = 'pendiente' then 'confirmada'
                    else estado
                  end,
    pagado      = coalesce(p_pagado, pagado),
    pagado_at   = case when p_pagado is true then now()
                       when p_pagado is false then null
                       else pagado_at end,
    metodo_pago = case when p_pagado is true then coalesce(p_metodo, 'efectivo')
                       when p_pagado is false then null
                       else metodo_pago end
  where id = p_id
  returning * into r;

  if r.id is null then
    raise exception 'NO_EXISTE';
  end if;
  return r;
end;
$$;
revoke all on function public.admin_cambiar_reserva(bigint, bigint, boolean, text, text) from public, anon;
grant execute on function public.admin_cambiar_reserva(bigint, bigint, boolean, text, text) to authenticated;

-- =====================================================
--  5. HAZTE ADMIN
--  Primero crea tu cuenta normal en la app (app.html) con tu correo.
--  Luego cambia el correo de abajo por el tuyo, y corre SOLO estas líneas
--  (selecciónalas y presiona Run).
--  Para dar acceso a alguien de tu staff, repite con su correo.
-- =====================================================
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'TU_CORREO@ejemplo.com'
-- on conflict do nothing;

-- Para QUITAR a alguien:
-- delete from public.admins
-- where user_id = (select id from auth.users where email = 'CORREO@ejemplo.com');
