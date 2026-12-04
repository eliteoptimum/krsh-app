-- =====================================================
--  KRSH · Versión 2.0.21 · Permisos para las funciones (notificaciones, Wallet, pagos)
--  Copia TODO este archivo, pégalo en Supabase > SQL Editor y presiona "Run".
--  Se puede correr más de una vez sin problema.
--
--  Por qué: tu proyecto usa las llaves nuevas de Supabase (sb_secret_...).
--  Con ellas, las funciones entran como "service_role", y ese rol no tenía
--  permiso de leer tus tablas. Por eso enviar-push no encontraba tu celular.
--  Esto NO le da permisos a la app ni a la página: solo a tus funciones del servidor.
-- =====================================================

-- Todas las tablas que ya existen (push_suscripciones, reservas, paquetes, admins, avisos,
-- extras, membresías, etc.)
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Y las tablas que se creen después, para que no vuelva a pasar
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;

-- Revisión: debe salir "si" en las 4 filas
select t as tabla, case when has_table_privilege('service_role', 'public.' || t, 'select') then 'si' else 'NO' end as puede_leer
from unnest(array['push_suscripciones', 'reservas', 'paquetes', 'admins']) as t;
