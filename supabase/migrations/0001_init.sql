-- NeuroPaper AI: perfiles y análisis guardados.
-- El navegador solo lee (y borra sus análisis); la Edge Function inserta con la service role key.
-- El PDF nunca se guarda: solo el JSON del resultado.

create table public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  plan       text not null default 'free' check (plan in ('free', 'pro')),
  created_at timestamptz not null default now()
);

create table public.analyses (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users on delete cascade,
  file_name     text not null,
  page_count    int not null,
  result        jsonb not null,
  model         text not null,
  input_tokens  int not null,  -- sumados de todos los intentos, para el costo real
  output_tokens int not null,
  created_at    timestamptz not null default now()
);
create index analyses_user_created on public.analyses (user_id, created_at desc); -- historial y cuota del mes

-- ── Permisos: el proyecto no da acceso automático a tablas nuevas ──
revoke all on public.profiles, public.analyses from anon, authenticated;
grant select on public.profiles to authenticated;          -- nadie cambia su plan desde el cliente
grant select, delete on public.analyses to authenticated;  -- insertar solo desde la función
grant all on public.profiles, public.analyses to service_role;

alter table public.profiles enable row level security;
alter table public.analyses enable row level security;

create policy "cada quien lee su perfil" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "cada quien lee sus análisis" on public.analyses
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "cada quien borra sus análisis" on public.analyses
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ── Perfil free al registrarse ──
create function public.handle_new_user() returns trigger
  language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
