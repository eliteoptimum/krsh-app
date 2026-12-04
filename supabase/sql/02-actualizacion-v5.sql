-- =====================================================
--  KRSH · Actualización v5 (botón "Eliminar cuenta" de la app)
--  Pégalo en Supabase → SQL Editor → Run. Solo se corre una vez.
-- =====================================================
create or replace function public.eliminar_mi_cuenta()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'NO_SESION';
  end if;
  -- Cancela sus reservas que todavía no pasan
  update public.reservas
     set estado = 'cancelada'
   where user_id = auth.uid()
     and fecha >= current_date
     and estado <> 'cancelada';
  -- Borra la cuenta (sus reservas viejas se quedan sin dueño para tus registros)
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.eliminar_mi_cuenta() from public, anon;
grant execute on function public.eliminar_mi_cuenta() to authenticated;
