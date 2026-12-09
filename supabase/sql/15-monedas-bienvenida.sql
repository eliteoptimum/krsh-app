-- =====================================================
--  KRSH 2.1.2 · 20 monedas de bienvenida
--  Cada cuenta NUEVA recibe 20 monedas KRSH al registrarse.
--  Salen en la app como "Recibiste 20 monedas KRSH · Bienvenida a KRSH"
--  (cuentan como regalo del equipo). Las cuentas que ya existen no reciben nada.
--  Se puede correr más de una vez sin problema.
-- =====================================================
create or replace function public.krsh_monedas_bienvenida()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  begin
    if not exists (select 1 from public.monedas_movimientos where user_id = new.id and motivo = 'Bienvenida a KRSH') then
      insert into public.monedas_movimientos (user_id, cantidad, motivo, tipo)
      values (new.id, 20, 'Bienvenida a KRSH', 'staff');
    end if;
  exception when others then
    -- Nunca debe impedir que alguien cree su cuenta
    raise warning 'krsh_monedas_bienvenida: %', sqlerrm;
  end;
  return new;
end;
$$;
revoke all on function public.krsh_monedas_bienvenida() from public, anon, authenticated;

drop trigger if exists krsh_monedas_bienvenida on auth.users;
create trigger krsh_monedas_bienvenida
  after insert on auth.users
  for each row execute function public.krsh_monedas_bienvenida();
