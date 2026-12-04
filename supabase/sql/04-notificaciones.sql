-- =====================================================
--  KRSH · NOTIFICACIONES PUSH (versión 2.0.9)
--  Cópialo TODO en Supabase → SQL Editor → New query → Run.
--  Se puede correr varias veces sin problema.
--
--  Antes de correrlo ya debes haber corrido supabase.sql,
--  supabase-actualizacion-v5.sql y supabase-admin.sql.
-- =====================================================

-- 1. Herramientas de Supabase que usamos
--    pg_net  = la base de datos puede llamar a la función que manda las notificaciones
--    pg_cron = revisa cada 5 minutos si alguien tiene sesión en 1 hora
create extension if not exists pg_net;
create extension if not exists pg_cron;

-- 2. Los celulares que activaron notificaciones
create table if not exists public.push_suscripciones (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  prefs       jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.push_suscripciones enable row level security;
-- Nadie la lee directo desde la app: solo con las funciones de abajo.
revoke all on public.push_suscripciones from anon, authenticated;

-- Guardar este celular (si el celular era de otra cuenta, pasa a la nueva)
create or replace function public.guardar_suscripcion(p_endpoint text, p_p256dh text, p_auth text, p_prefs jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'SIN_SESION'; end if;
  if char_length(p_endpoint) > 1000 or char_length(p_p256dh) > 200 or char_length(p_auth) > 100 then
    raise exception 'DATOS_INVALIDOS';
  end if;
  insert into public.push_suscripciones (user_id, endpoint, p256dh, auth, prefs)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, coalesce(p_prefs, '{}'::jsonb))
  on conflict (endpoint) do update
    set user_id = auth.uid(), p256dh = excluded.p256dh, auth = excluded.auth,
        prefs = excluded.prefs, updated_at = now();
end $$;

-- Quitar este celular
create or replace function public.quitar_suscripcion(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from public.push_suscripciones where endpoint = p_endpoint and user_id = auth.uid();
$$;

-- Cuando cambia qué avisos quiere (recordatorio, promociones, etc.)
create or replace function public.prefs_suscripcion(p_prefs jsonb)
returns void language sql security definer set search_path = public as $$
  update public.push_suscripciones set prefs = coalesce(p_prefs, '{}'::jsonb), updated_at = now()
  where user_id = auth.uid();
$$;

revoke all on function public.guardar_suscripcion(text, text, text, jsonb) from public, anon;
revoke all on function public.quitar_suscripcion(text) from public, anon;
revoke all on function public.prefs_suscripcion(jsonb) from public, anon;
grant execute on function public.guardar_suscripcion(text, text, text, jsonb) to authenticated;
grant execute on function public.quitar_suscripcion(text) to authenticated;
grant execute on function public.prefs_suscripcion(jsonb) to authenticated;

-- 3. Para no mandar el recordatorio dos veces
alter table public.reservas add column if not exists recordatorio_enviado boolean not null default false;

-- 4. Clave secreta entre la base de datos y la función enviar-push
--    (es la MISMA que pegas en Edge Functions → Secrets como KRSH_SECRETO)
do $$
declare v_id uuid;
begin
  select id into v_id from vault.secrets where name = 'krsh_push_secreto';
  if v_id is null then
    perform vault.create_secret('PEGA_AQUI_TU_KRSH_SECRETO', 'krsh_push_secreto');
  else
    perform vault.update_secret(v_id, 'PEGA_AQUI_TU_KRSH_SECRETO');
  end if;
end $$;

-- 5. Llamar a la función enviar-push (si algo falla, la reserva se guarda igual)
create or replace function public.krsh_avisar(p_body jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_secreto text;
begin
  select decrypted_secret into v_secreto from vault.decrypted_secrets where name = 'krsh_push_secreto';
  if v_secreto is null then return; end if;
  perform net.http_post(
    url     := 'https://sseazzbijktxiooytmiq.supabase.co/functions/v1/enviar-push',
    body    := p_body,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-krsh-secreto', v_secreto)
  );
exception when others then
  raise warning 'krsh_avisar: %', sqlerrm;
end $$;
revoke all on function public.krsh_avisar(jsonb) from public, anon, authenticated;

-- 6. Avisos automáticos
--    a) Reserva nueva  → al cliente "Tu reserva está lista" y al staff "Nueva reserva"
create or replace function public.push_reserva_nueva()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.krsh_avisar(jsonb_build_object('tipo', 'reserva_nueva', 'id', new.id));
  return new;
end $$;
drop trigger if exists push_reserva_nueva on public.reservas;
create trigger push_reserva_nueva after insert on public.reservas
  for each row execute function public.push_reserva_nueva();

--    b) El staff cancela una reserva → al cliente
--       (si la cancela el mismo cliente desde la app, no le llega nada)
create or replace function public.push_reserva_cambio()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.estado = 'cancelada' and old.estado is distinct from 'cancelada'
     and auth.uid() is distinct from new.user_id then
    perform public.krsh_avisar(jsonb_build_object('tipo', 'reserva_cancelada', 'id', new.id));
  end if;
  return new;
end $$;
drop trigger if exists push_reserva_cambio on public.reservas;
create trigger push_reserva_cambio after update of estado on public.reservas
  for each row execute function public.push_reserva_cambio();

--    c) Publicas un aviso nuevo en la tabla avisos → a todos los que tienen "Promociones" activado
create or replace function public.push_aviso_nuevo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.activo then
    perform public.krsh_avisar(jsonb_build_object('tipo', 'aviso', 'id', new.id));
  end if;
  return new;
end $$;
drop trigger if exists push_aviso_nuevo on public.avisos;
create trigger push_aviso_nuevo after insert on public.avisos
  for each row execute function public.push_aviso_nuevo();

-- 7. Recordatorio "Tu sesión es en 1 hora": se revisa cada 5 minutos
do $$
begin
  perform cron.unschedule('krsh-recordatorios');
exception when others then null;
end $$;
select cron.schedule('krsh-recordatorios', '*/5 * * * *', $$ select public.krsh_avisar('{"tipo":"recordatorios"}'::jsonb) $$);

-- Listo. Para probar: en Supabase → Table Editor → avisos → Insert row,
-- escribe un título y un texto. A los celulares con notificaciones les llega en segundos.
