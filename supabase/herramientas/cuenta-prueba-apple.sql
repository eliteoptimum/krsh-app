-- =====================================================
--  KRSH · Cuenta de prueba para Apple (App Review)
--  Apple pide un usuario y contraseña de cliente para revisar la app.
--
--  ANTES de correr esto:
--   1. En la app (o en la página → Reservar → Crear cuenta) cree una cuenta NUEVA de cliente:
--        Nombre: Cliente Demo · Teléfono: 5500000000 · Nacimiento: 1 de enero de 1995
--        Correo: el que usted quiera (ej. demo.apple@krsh.mx), contraseña: la que usted quiera.
--      (No use su cuenta ni una cuenta de staff.)
--   2. Cambie el correo de abajo (línea "v_correo") por el que usó.
--   3. Supabase → SQL Editor → pegue este archivo completo → Run.
--
--  Qué hace:
--   - Confirma el correo (Apple no puede abrir el correo de confirmación).
--   - Completa nombre, teléfono y fecha de nacimiento si faltan.
--   - Le crea una reserva CONFIRMADA de First Break dentro de 30 días a las 18:00 (nunca en lunes)
--     (si ya tiene una reserva próxima, no crea otra).
--  Se puede correr las veces que quiera. Si la reserva ya pasó, córralo otra vez.
--  Cuando Apple apruebe la app, cancele esa reserva en el panel: ocupa una sala real.
-- =====================================================
do $$
declare
  v_correo  text := 'demo.apple@krsh.mx';   -- <-- CAMBIE ESTE CORREO
  v_user    auth.users%rowtype;
  v_paquete bigint;
  v_nombre  text;
  v_tel     text;
  v_res     bigint;
  -- 30 días adelante; si cae en lunes (cerrado), se pasa al martes
  v_fecha   date := current_date + 30 + (case when extract(isodow from current_date + 30) = 1 then 1 else 0 end);
begin
  select * into v_user from auth.users where lower(email) = lower(trim(v_correo));
  if not found then
    raise exception 'No existe la cuenta %. Primero créela en la app y luego corra este archivo.', v_correo;
  end if;

  -- 1. Correo confirmado
  update auth.users set email_confirmed_at = coalesce(email_confirmed_at, now()) where id = v_user.id;

  -- 2. Datos que la app necesita (no borra lo que ya tenga)
  update auth.users
     set raw_user_meta_data = jsonb_build_object('nombre', 'Cliente Demo', 'telefono', '5500000000', 'nacimiento', '1995-01-01')
                              || coalesce(raw_user_meta_data, '{}'::jsonb)
   where id = v_user.id;
  select coalesce(nullif(raw_user_meta_data->>'nombre', ''), 'Cliente Demo'),
         coalesce(nullif(raw_user_meta_data->>'telefono', ''), '5500000000')
    into v_nombre, v_tel from auth.users where id = v_user.id;

  -- 3. Una reserva próxima, confirmada
  if exists (select 1 from public.reservas where user_id = v_user.id and fecha >= current_date and estado <> 'cancelada') then
    raise notice 'La cuenta % ya tiene una reserva próxima. No se creó otra.', v_correo;
  else
    select id into v_paquete from public.paquetes where activo and nombre ilike 'First Break%' order by id limit 1;
    if v_paquete is null then
      select id into v_paquete from public.paquetes where activo order by orden nulls last, id limit 1;
    end if;
    insert into public.reservas (nombre, telefono, email, paquete_id, fecha, hora, personas, estado, user_id, comentarios)
    values (v_nombre, v_tel, v_user.email, v_paquete, v_fecha, '18:00', 1, 'confirmada', v_user.id, 'Cuenta de prueba para Apple (App Review)')
    returning id into v_res;
    raise notice 'Reserva % creada para % el % a las 18:00.', v_res, v_correo, v_fecha;
  end if;
end $$;

-- Para revisar: debe salir la cuenta con correo confirmado y su reserva
select u.email, u.email_confirmed_at is not null as correo_confirmado, r.id as reserva, r.fecha, r.hora, r.estado
  from auth.users u left join public.reservas r on r.user_id = u.id and r.fecha >= current_date
 where lower(u.email) = lower('demo.apple@krsh.mx');   -- <-- y aquí el mismo correo
