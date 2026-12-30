-- Verificación de RLS (solo en local, todo se deshace al final):
--   supabase db reset && docker exec -i supabase_db_neuro-paper-ai psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/rls.sql
-- Termina con "RLS OK"; cualquier fallo aborta con un error.
begin;

-- Dos usuarios; el trigger les crea el perfil free
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@prueba.co'),
  ('00000000-0000-0000-0000-00000000000b', 'b@prueba.co');
insert into public.analyses (user_id, file_name, page_count, result, model, input_tokens, output_tokens) values
  ('00000000-0000-0000-0000-00000000000a', 'a.pdf', 10, '{}', 'm', 1, 1),
  ('00000000-0000-0000-0000-00000000000b', 'b.pdf', 10, '{}', 'm', 1, 1);

do $$ begin
  assert (select count(*) from public.profiles where plan = 'free') = 2, 'el trigger no creó los perfiles free';
end $$;

-- Desde aquí, el usuario A con su sesión
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);

do $$
declare n int;
begin
  assert (select count(*) from public.analyses) = 1, 'A ve análisis que no son suyos';
  assert (select file_name from public.analyses) = 'a.pdf', 'A no ve su análisis';
  assert (select count(*) from public.profiles) = 1, 'A ve perfiles ajenos';

  delete from public.analyses where file_name = 'b.pdf';
  get diagnostics n = row_count;
  assert n = 0, 'A borró un análisis de B';

  begin
    update public.profiles set plan = 'pro';
    raise exception 'A pudo cambiar su plan';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.analyses (user_id, file_name, page_count, result, model, input_tokens, output_tokens)
      values ('00000000-0000-0000-0000-00000000000a', 'x.pdf', 1, '{}', 'm', 1, 1);
    raise exception 'A pudo insertar un análisis desde el cliente';
  exception when insufficient_privilege then null;
  end;

  delete from public.analyses where file_name = 'a.pdf';
  get diagnostics n = row_count;
  assert n = 1, 'A no pudo borrar su propio análisis';
end $$;

-- Sin sesión (anon) no se ve nada
set local role anon;
do $$ begin
  begin
    perform 1 from public.analyses;
    raise exception 'anon puede leer analyses';
  exception when insufficient_privilege then null;
  end;
end $$;

-- Borrar el usuario B borra sus análisis y su perfil (cascada)
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000b';
do $$ begin
  assert not exists (select 1 from public.analyses where user_id = '00000000-0000-0000-0000-00000000000b'), 'la cascada no borró los análisis de B';
  assert not exists (select 1 from public.profiles where id = '00000000-0000-0000-0000-00000000000b'), 'la cascada no borró el perfil de B';
end $$;

select 'RLS OK' as resultado;
rollback;
