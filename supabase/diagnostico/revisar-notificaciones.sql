-- KRSH · Revisar notificaciones
-- Pega esto en Supabase → SQL Editor → New query → Run.
-- Sale UNA tabla con 6 renglones. Mándale captura a Claude.

select '1. Celulares registrados' as revision,
       (select count(*) from public.push_suscripciones)::text as resultado
union all
select '2. Clave secreta guardada',
       case when exists (select 1 from vault.secrets where name = 'krsh_push_secreto') then 'sí' else 'NO' end
union all
select '3. Aviso automático en avisos',
       case when exists (select 1 from pg_trigger where tgname = 'push_aviso_nuevo') then 'sí' else 'NO' end
union all
select '4. Recordatorio cada 5 min',
       case when exists (select 1 from cron.job where jobname = 'krsh-recordatorios') then 'sí' else 'NO' end
union all
select '5. Últimas respuestas de la función',
       coalesce((select string_agg(coalesce(status_code::text, 'sin respuesta') || ' ' || left(coalesce(content, error_msg, ''), 60), ' | ' order by id desc)
                 from (select * from net._http_response order by id desc limit 3) x), 'ninguna llamada todavía')
union all
select '6. Últimos avisos',
       coalesce((select string_agg(id || ': ' || coalesce(titulo, '(sin título)'), ' | ' order by id desc)
                 from (select * from public.avisos order by id desc limit 3) y), 'ninguno');
