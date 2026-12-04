-- =====================================================
--  KRSH · v2.0.24
--  1) Perfil de tus amigos (lo que ves al tocar a un amigo)
--  2) Temporada Héroes (diciembre): premios diarios, cofres raros, retos y disfraces
--  Se puede correr más de una vez sin problema.
-- =====================================================

-- ---------- 1. Perfil de un amigo ----------
-- Solo lo puedes ver si son amigos o ya vinieron juntos.
-- No regresa teléfono, correo ni nombres de acompañantes.
create or replace function public.perfil_amigo(p_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  yo uuid := auth.uid();
  u auth.users%rowtype;
  hoy date := (now() at time zone 'America/Mexico_City')::date;
  v_mem jsonb;
  v_res jsonb;
begin
  if yo is null then raise exception 'NO_SESION'; end if;
  if not (
    public.krsh_son_amigos(yo, p_id)
    or exists (select 1 from public.reservas r where r.estado <> 'cancelada'
               and ((r.user_id = yo and p_id = any(r.invitados)) or (r.user_id = p_id and yo = any(r.invitados))))
  ) then
    raise exception 'NO_SON_AMIGOS';
  end if;
  select * into u from auth.users where id = p_id;
  if not found then raise exception 'NO_EXISTE'; end if;

  select jsonb_build_object('plan', m.plan_id, 'nombre', coalesce(m.config->>'nombre', p.nombre, 'KRSH Custom'), 'estado', m.estado)
    into v_mem
  from public.membresias m
  left join public.membresia_planes p on p.id = m.plan_id
  where m.user_id = p_id
    and (m.estado in ('pending_payment', 'active', 'past_due', 'suspended') or (m.estado = 'canceled' and m.periodo_fin >= hoy))
  order by m.created_at desc
  limit 1;

  select coalesce(jsonb_agg(jsonb_build_object(
      'id', r.id, 'fecha', r.fecha, 'hora', r.hora, 'estado', r.estado, 'pagado', r.pagado,
      'paquete_id', r.paquete_id, 'personas', r.personas, 'total', r.total,
      'extras', r.extras, 'canjes', r.canjes, 'created_at', r.created_at,
      'rotos', r.rotos, 'rotos_total', r.rotos_total, 'rotos_estado', r.rotos_estado,
      -- los nombres de acompañantes no se mandan: solo una marca para contarlos
      'acompanantes', (select coalesce(jsonb_agg(md5(lower(trim(x)))), '[]') from unnest(r.acompanantes) x where trim(x) <> '')
    ) order by r.fecha, r.hora), '[]')
    into v_res
  from public.reservas r
  where r.user_id = p_id and r.estado <> 'cancelada';

  return jsonb_build_object(
    'id', u.id,
    'nombre', u.raw_user_meta_data->>'nombre',
    'personaje', u.raw_user_meta_data->'personaje',
    'alta', u.created_at,
    'cumple', nullif(substr(coalesce(u.raw_user_meta_data->>'nacimiento', ''), 6, 5), ''),
    'perfil_completo', coalesce(u.raw_user_meta_data->>'nombre', '') <> '' and coalesce(u.raw_user_meta_data->>'telefono', '') <> '' and coalesce(u.raw_user_meta_data->>'nacimiento', '') <> '',
    'membresia', v_mem,
    'monedas', greatest(0, public.krsh_monedas_de(p_id)),
    'reservas', v_res,
    'temporada_dias', (select count(*) from public.temporada_premios t where t.user_id = p_id and t.tipo = 'dia' and t.temporada = 'heroes-2026'),
    'veces_juntos', (select count(*) from public.reservas r where r.estado <> 'cancelada'
                     and ((r.user_id = yo and p_id = any(r.invitados)) or (r.user_id = p_id and yo = any(r.invitados))))
  );
end;
$$;

-- ---------- 2. Temporada Héroes ----------
-- Lo que ya ganaste en la temporada (cosas del personaje, monedas, cofres, retos)
create table if not exists public.temporada_premios (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  temporada  text not null,
  clave      text not null,                  -- 'dia-5', 'reto-s1_dias', 'semana-1'
  tipo       text not null check (tipo in ('dia', 'reto', 'semana')),
  articulos  text[] not null default '{}',   -- cosas del personaje que te da ('casco:armadura', ...)
  monedas    integer not null default 0,
  cofre      text,                           -- si fue cofre raro: qué disfraz salió
  dia_local  date not null,                  -- día (hora de México) en que lo reclamaste
  created_at timestamptz not null default now(),
  unique (user_id, temporada, clave)
);
create index if not exists temporada_premios_user on public.temporada_premios(user_id, temporada);
alter table public.temporada_premios enable row level security;
drop policy if exists "veo mis premios" on public.temporada_premios;
create policy "veo mis premios" on public.temporada_premios for select to authenticated
  using (user_id = auth.uid() or public.es_admin());
revoke insert, update, delete on public.temporada_premios from anon, authenticated;
grant select on public.temporada_premios to authenticated;
grant all on public.temporada_premios to service_role;

-- Fechas de la temporada. Para moverla, cambia estas dos fechas (y las de temporada.js).
create or replace function public.krsh_temporada()
returns table (id text, inicio date, fin date)
language sql immutable
as $$ select 'heroes-2026'::text, date '2026-12-01', date '2026-12-31'; $$;

-- Premios de cada día (los mismos que temporada.js). tipo: item, monedas o cofre.
create or replace function public.krsh_pase_dia(n int)
returns table (tipo text, articulos text[], monedas int)
language sql immutable
as $$
  select t.tipo, t.articulos, t.monedas from (values
    (1, 'item', array['lentes:antifaz'], 0),
    (2, 'item', array['fondo:ciudad'], 0),
    (3, 'item', array['pelo:heroe'], 0),
    (4, 'cofre', '{}'::text[], 0),
    (5, 'item', array['marca:energia'], 0),
    (6, 'item', array['arma:arco'], 0),
    (7, 'monedas', '{}'::text[], 20),
    (8, 'item', array['fondo:telarana'], 0),
    (9, 'item', array['expresion:determinado'], 0),
    (10, 'item', array['lentes:hud'], 0),
    (11, 'cofre', '{}'::text[], 0),
    (12, 'item', array['pelo:melena'], 0),
    (13, 'item', array['fondo:tormenta'], 0),
    (14, 'monedas', '{}'::text[], 20),
    (15, 'item', array['casco:alado'], 0),
    (16, 'item', array['arma:martillo_trueno'], 0),
    (17, 'item', array['ropa:capa'], 0),
    (18, 'cofre', '{}'::text[], 0),
    (19, 'item', array['marca:hollin'], 0),
    (20, 'item', array['fondo:cosmos'], 0),
    (21, 'monedas', '{}'::text[], 30),
    (22, 'item', array['pelo:largo_villano'], 0),
    (23, 'item', array['arma:cetro'], 0),
    (24, 'item', array['fondo:portal'], 0),
    (25, 'cofre', '{}'::text[], 0),
    (26, 'item', array['casco:cuernos_caos'], 0),
    (27, 'item', array['fondo:multiverso'], 0),
    (28, 'monedas', '{}'::text[], 30),
    (29, 'item', array['fondo:laboratorio'], 0),
    (30, 'item', array['ropa:caos'], 0)
  ) as t(dia, tipo, articulos, monedas)
  where t.dia = n;
$$;

-- Retos de cada semana: 20 monedas cada uno. Al completar los 3 de una semana, te llevas su disfraz.
create or replace function public.krsh_retos()
returns table (reto text, semana int, meta int)
language sql immutable
as $$
  select * from (values
    ('s1_dias', 1, 3), ('s1_amigo', 1, 1), ('s1_reserva', 1, 1),
    ('s2_dias', 2, 7), ('s2_cofre', 2, 1), ('s2_visita', 2, 1),
    ('s3_dias', 3, 12), ('s3_tienda', 3, 1), ('s3_equipo', 3, 1),
    ('s4_dias', 4, 20), ('s4_amigos', 4, 3), ('s4_navidad', 4, 1)
  ) as t(reto, semana, meta);
$$;
-- Disfraz de cada semana y de cada cofre (las cosas que te da)
create or replace function public.krsh_disfraz(p text)
returns text[]
language sql immutable
as $$
  select case p
    when 'armadura'  then array['casco:armadura', 'ropa:armadura']
    when 'centinela' then array['casco:centinela', 'ropa:estelar', 'arma:escudo']
    when 'tejedor'   then array['casco:tejedor', 'ropa:tejedor']
    when 'destino'   then array['casco:destino', 'ropa:destino']
    when 'furia'     then array['piel:6', 'ropa:rota']
    when 'cosmica'   then array['ropa:cosmica']
    when 'sigilo'    then array['ropa:sigilo']
    when 'hechicero' then array['ropa:hechicero']
  end;
$$;
create or replace function public.krsh_semana_inicio(n int)
returns date
language sql immutable
as $$ select (select inicio from public.krsh_temporada()) + (n - 1) * 7; $$;

-- Avance de un reto (se calcula con tus datos reales)
create or replace function public.krsh_reto_avance(yo uuid, p_reto text)
returns int
language plpgsql stable security definer set search_path = public
as $$
declare
  t record;
  v int := 0;
begin
  select * into t from public.krsh_temporada();
  case
    when p_reto like '%_dias' then
      select count(*) into v from public.temporada_premios where user_id = yo and temporada = t.id and tipo = 'dia';
    when p_reto in ('s1_amigo', 's4_amigos') then
      select count(*) into v from public.amistades where yo in (a, b);
    when p_reto = 's1_reserva' then
      select count(*) into v from public.reservas where user_id = yo and estado <> 'cancelada' and created_at >= t.inicio;
    when p_reto = 's2_cofre' then
      select count(*) into v from public.temporada_premios where user_id = yo and temporada = t.id and cofre is not null;
    when p_reto = 's2_visita' then
      select count(*) into v from public.reservas where user_id = yo and pagado and fecha between t.inicio and t.fin;
    when p_reto = 's3_tienda' then
      select count(*) into v from public.monedas_movimientos where user_id = yo and tipo = 'tienda' and created_at >= t.inicio;
    when p_reto = 's3_equipo' then
      select count(*) into v from public.reservas where user_id = yo and pagado and personas >= 2 and fecha between t.inicio and t.fin;
    when p_reto = 's4_navidad' then
      select count(*) into v from public.reservas where user_id = yo and pagado and fecha between date '2026-12-20' and t.fin;
    else v := 0;
  end case;
  return v;
end;
$$;
revoke all on function public.krsh_reto_avance(uuid, text) from public, anon, authenticated;

-- Todo lo de tu temporada en una sola llamada
create or replace function public.temporada_estado()
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  yo uuid := auth.uid();
  t record;
  hoy date := (now() at time zone 'America/Mexico_City')::date;
begin
  if yo is null then raise exception 'NO_SESION'; end if;
  select * into t from public.krsh_temporada();
  return jsonb_build_object(
    'id', t.id, 'inicio', t.inicio, 'fin', t.fin, 'hoy', hoy,
    'premios', (select coalesce(jsonb_agg(jsonb_build_object('clave', p.clave, 'tipo', p.tipo, 'articulos', p.articulos, 'monedas', p.monedas, 'cofre', p.cofre, 'dia_local', p.dia_local) order by p.created_at), '[]')
                from public.temporada_premios p where p.user_id = yo and p.temporada = t.id),
    'hoy_reclamado', exists (select 1 from public.temporada_premios p where p.user_id = yo and p.temporada = t.id and p.tipo = 'dia' and p.dia_local = hoy),
    'retos', (select jsonb_object_agg(r.reto, jsonb_build_object('semana', r.semana, 'meta', r.meta,
                'avance', least(r.meta, public.krsh_reto_avance(yo, r.reto)),
                'reclamado', exists (select 1 from public.temporada_premios p where p.user_id = yo and p.temporada = t.id and p.clave = 'reto-' || r.reto)))
              from public.krsh_retos() r)
  );
end;
$$;

-- Reclamar el premio de hoy (uno por día; van en orden del 1 al 30)
create or replace function public.reclamar_dia()
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  yo uuid := auth.uid();
  t record;
  d record;
  hoy date := (now() at time zone 'America/Mexico_City')::date;
  n int;
  v_cofre text;
  v_art text[];
  v_mon int;
begin
  if yo is null then raise exception 'NO_SESION'; end if;
  select * into t from public.krsh_temporada();
  if hoy < t.inicio then raise exception 'TEMPORADA_NO_EMPIEZA'; end if;
  if hoy > t.fin then raise exception 'TEMPORADA_TERMINO'; end if;
  perform pg_advisory_xact_lock(hashtext('temp' || yo::text));
  if exists (select 1 from public.temporada_premios where user_id = yo and temporada = t.id and tipo = 'dia' and dia_local = hoy) then
    raise exception 'YA_RECLAMASTE_HOY';
  end if;
  select count(*) + 1 into n from public.temporada_premios where user_id = yo and temporada = t.id and tipo = 'dia';
  if n > 30 then raise exception 'PASE_COMPLETO'; end if;
  select * into d from public.krsh_pase_dia(n);
  v_art := d.articulos; v_mon := d.monedas;
  if d.tipo = 'cofre' then
    -- Cofre raro: un disfraz al azar que todavía no tengas
    select c into v_cofre from unnest(array['furia', 'cosmica', 'sigilo', 'hechicero']) c
    where not exists (select 1 from public.temporada_premios p where p.user_id = yo and p.temporada = t.id and p.cofre = c)
    order by random() limit 1;
    if v_cofre is null then v_mon := 25; else v_art := public.krsh_disfraz(v_cofre); end if;
  end if;
  insert into public.temporada_premios (user_id, temporada, clave, tipo, articulos, monedas, cofre, dia_local)
  values (yo, t.id, 'dia-' || n, 'dia', v_art, v_mon, v_cofre, hoy);
  if v_mon > 0 then
    insert into public.monedas_movimientos (user_id, cantidad, motivo, tipo)
    values (yo, v_mon, 'Temporada Héroes: día ' || n, 'temporada');
  end if;
  return jsonb_build_object('dia', n, 'tipo', d.tipo, 'articulos', v_art, 'monedas', v_mon, 'cofre', v_cofre);
end;
$$;

-- Reclamar un reto cumplido: 20 monedas. Si ya tienes los 3 de esa semana, también su disfraz.
create or replace function public.reclamar_reto(p_reto text)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  yo uuid := auth.uid();
  t record;
  r record;
  hoy date := (now() at time zone 'America/Mexico_City')::date;
  v_disfraz text;
  v_art text[] := '{}';
begin
  if yo is null then raise exception 'NO_SESION'; end if;
  select * into t from public.krsh_temporada();
  select * into r from public.krsh_retos() x where x.reto = p_reto;
  if not found then raise exception 'NO_EXISTE'; end if;
  if hoy < public.krsh_semana_inicio(r.semana) then raise exception 'SEMANA_NO_EMPIEZA'; end if;
  if hoy > t.fin then raise exception 'TEMPORADA_TERMINO'; end if;
  perform pg_advisory_xact_lock(hashtext('temp' || yo::text));
  if exists (select 1 from public.temporada_premios where user_id = yo and temporada = t.id and clave = 'reto-' || p_reto) then
    raise exception 'YA_RECLAMADO';
  end if;
  if public.krsh_reto_avance(yo, p_reto) < r.meta then raise exception 'RETO_INCOMPLETO'; end if;

  insert into public.temporada_premios (user_id, temporada, clave, tipo, monedas, dia_local)
  values (yo, t.id, 'reto-' || p_reto, 'reto', 20, hoy);
  insert into public.monedas_movimientos (user_id, cantidad, motivo, tipo)
  values (yo, 20, 'Temporada Héroes: reto cumplido', 'temporada');

  -- ¿Ya completó los 3 retos de la semana?
  if not exists (select 1 from public.krsh_retos() x where x.semana = r.semana
                 and not exists (select 1 from public.temporada_premios p where p.user_id = yo and p.temporada = t.id and p.clave = 'reto-' || x.reto)) then
    v_disfraz := (array['armadura', 'centinela', 'tejedor', 'destino'])[r.semana];
    v_art := public.krsh_disfraz(v_disfraz);
    insert into public.temporada_premios (user_id, temporada, clave, tipo, articulos, dia_local)
    values (yo, t.id, 'semana-' || r.semana, 'semana', v_art, hoy)
    on conflict (user_id, temporada, clave) do nothing;
  end if;
  return jsonb_build_object('reto', p_reto, 'monedas', 20, 'disfraz', v_disfraz, 'articulos', v_art);
end;
$$;

revoke all on function public.perfil_amigo(uuid) from public, anon;
grant execute on function public.perfil_amigo(uuid) to authenticated;
revoke all on function public.temporada_estado() from public, anon;
grant execute on function public.temporada_estado() to authenticated;
revoke all on function public.reclamar_dia() from public, anon;
grant execute on function public.reclamar_dia() to authenticated;
revoke all on function public.reclamar_reto(text) from public, anon;
grant execute on function public.reclamar_reto(text) to authenticated;
grant execute on all functions in schema public to service_role;

-- ---------- Revisión: debe salir una tablita con 3 filas que dicen "si" ----------
select 'perfil de amigos' as que, case when exists (select 1 from pg_proc where proname = 'perfil_amigo') then 'si' else 'NO' end as listo
union all
select 'premios de temporada', case when to_regclass('public.temporada_premios') is not null then 'si' else 'NO' end
union all
select 'retos y premios diarios', case when exists (select 1 from pg_proc where proname = 'reclamar_reto') and exists (select 1 from pg_proc where proname = 'reclamar_dia') then 'si' else 'NO' end;
