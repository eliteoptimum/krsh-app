-- KRSH · ¿Qué pasó con los últimos avisos?
-- Supabase → SQL Editor → New query → pega esto → Run. Manda captura.

select 'respuesta' as que, id::text as num, status_code::text as codigo, left(coalesce(content, error_msg, ''), 200) as detalle
from (select * from net._http_response
      where coalesce(content, '') not like '%"tipo":"recordatorios"%'
      order by id desc limit 4) r
union all
select 'celular', id::text, split_part(endpoint, '/', 3), 'guardado ' || to_char(updated_at, 'DD/MM HH24:MI') || ' · promos ' || coalesce(prefs->>'promos', 'true')
from public.push_suscripciones;
