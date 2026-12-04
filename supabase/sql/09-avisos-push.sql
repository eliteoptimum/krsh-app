-- =====================================================
--  KRSH · Versión 2.0.17 · Notificaciones en el celular
--  Copia TODO este archivo, pégalo en Supabase > SQL Editor y presiona "Run".
--  Se puede correr más de una vez sin problema.
--  Necesita que antes hayas corrido supabase-notificaciones.sql y supabase-solicitudes.sql.
--
--  Qué hace:
--   1. Avisa al celular cuando te mandan solicitud de amistad y cuando la aceptan.
--   2. Avisa al celular cuando recepción confirma tu reserva.
--   3. Agrega la "notificación de prueba" de Configuración → Notificaciones,
--      que además te dice qué falta si no llega.
-- =====================================================
create extension if not exists pg_net;

-- La misma función de antes, pero ahora regresa el número de llamada (para la prueba)
drop function if exists public.krsh_avisar(jsonb);
create or replace function public.krsh_avisar(p_body jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_secreto text;
  v_id bigint;
begin
  select decrypted_secret into v_secreto from vault.decrypted_secrets where name = 'krsh_push_secreto';
  if v_secreto is null then return null; end if;
  select net.http_post(
    url     := 'https://sseazzbijktxiooytmiq.supabase.co/functions/v1/enviar-push',
    body    := p_body,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-krsh-secreto', v_secreto)
  ) into v_id;
  return v_id;
exception when others then
  raise warning 'krsh_avisar: %', sqlerrm;
  return null;
end $$;
revoke all on function public.krsh_avisar(jsonb) from public, anon, authenticated;

-- ---------- 1. Solicitudes de amistad ----------
create or replace function public.push_solicitud()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.estado = 'pendiente' and (tg_op = 'INSERT' or old.estado is distinct from 'pendiente') then
    perform public.krsh_avisar(jsonb_build_object('tipo', 'solicitud', 'de', new.de, 'para', new.para));
  elsif new.estado = 'aceptada' and tg_op = 'UPDATE' and old.estado = 'pendiente' then
    perform public.krsh_avisar(jsonb_build_object('tipo', 'solicitud_aceptada', 'de', new.de, 'para', new.para));
  end if;
  return new;
end $$;
drop trigger if exists push_solicitud on public.solicitudes_amigo;
create trigger push_solicitud after insert or update of estado on public.solicitudes_amigo
  for each row execute function public.push_solicitud();

-- ---------- 2. Recepción confirma la reserva ----------
create or replace function public.push_reserva_confirmada()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.estado = 'confirmada' and old.estado = 'pendiente' and new.user_id is not null then
    perform public.krsh_avisar(jsonb_build_object('tipo', 'reserva_confirmada', 'id', new.id));
  end if;
  return new;
end $$;
drop trigger if exists push_reserva_confirmada on public.reservas;
create trigger push_reserva_confirmada after update of estado on public.reservas
  for each row execute function public.push_reserva_confirmada();

-- ---------- 3. Notificación de prueba ----------
create or replace function public.probar_push()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_id bigint;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  if not exists (select 1 from vault.secrets where name = 'krsh_push_secreto') then
    return jsonb_build_object('problema', 'sin_secreto');
  end if;
  v_id := public.krsh_avisar(jsonb_build_object('tipo', 'prueba', 'user', auth.uid()));
  return jsonb_build_object(
    'llamada', v_id,
    'celulares', (select count(*) from public.push_suscripciones where user_id = auth.uid())
  );
end $$;
revoke all on function public.probar_push() from public, anon;
grant execute on function public.probar_push() to authenticated;

create or replace function public.resultado_push(p_llamada bigint)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('status', r.status_code, 'respuesta', left(coalesce(r.content, ''), 600), 'error', r.error_msg, 'timeout', r.timed_out)
  from net._http_response r
  where r.id = p_llamada and auth.uid() is not null;
$$;
revoke all on function public.resultado_push(bigint) from public, anon;
grant execute on function public.resultado_push(bigint) to authenticated;
