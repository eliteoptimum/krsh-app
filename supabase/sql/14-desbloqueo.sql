-- =====================================================
--  KRSH · Desbloquear todo (v2.0.28)
--  El staff puede activarle a cualquier persona (o a sí mismo)
--  TODOS los logros, ropa, cascos, armas y disfraces.
--  Se puede correr más de una vez sin problema.
-- =====================================================

create table if not exists public.desbloqueo_total (
  user_id uuid primary key references auth.users (id) on delete cascade,
  activado_por uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.desbloqueo_total enable row level security;

-- Cada quien ve si lo tiene; el staff ve a todos. Nadie escribe directo (solo con la función de abajo).
drop policy if exists "ver mi desbloqueo o staff" on public.desbloqueo_total;
create policy "ver mi desbloqueo o staff" on public.desbloqueo_total
  for select to authenticated
  using (user_id = auth.uid() or public.es_admin());

grant select on public.desbloqueo_total to authenticated;
grant all on public.desbloqueo_total to service_role;

-- Activar / quitar (solo staff)
create or replace function public.admin_desbloquear(p_user uuid, p_activar boolean)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.es_admin() then
    raise exception 'SOLO_STAFF';
  end if;
  if p_activar then
    insert into public.desbloqueo_total (user_id, activado_por)
    values (p_user, auth.uid())
    on conflict (user_id) do nothing;
  else
    delete from public.desbloqueo_total where user_id = p_user;
  end if;
  return p_activar;
end;
$$;

revoke all on function public.admin_desbloquear(uuid, boolean) from public;
grant execute on function public.admin_desbloquear(uuid, boolean) to authenticated;
grant execute on function public.admin_desbloquear(uuid, boolean) to service_role;

-- Revisión: debe salir 1 fila con "si"
select case when exists (select 1 from pg_proc where proname = 'admin_desbloquear') then 'si' else 'no' end as listo;
