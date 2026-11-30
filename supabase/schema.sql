-- CASI · Lista de precios — estructura de la base de datos en Supabase
-- Cada tabla guarda documentos JSON (id + data), igual que la versión anterior de la página.

create table if not exists public.productos       (id text primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
create table if not exists public.fuentes         (id text primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
create table if not exists public.actualizaciones (id text primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
create table if not exists public.config          (id text primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
create table if not exists public.publico         (id text primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());

-- Usuarios habilitados: sólo estos emails ven y editan la lista, aunque alguien logre crearse una cuenta.
create table if not exists public.usuarios (email text primary key, nombre text, creado timestamptz not null default now());

create or replace function public.autorizado() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.usuarios where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
revoke all on function public.autorizado() from public, anon;
grant execute on function public.autorizado() to authenticated;

alter table public.productos       enable row level security;
alter table public.fuentes         enable row level security;
alter table public.actualizaciones enable row level security;
alter table public.config          enable row level security;
alter table public.publico         enable row level security;
alter table public.usuarios        enable row level security;

do $$
declare t text;
begin
  foreach t in array array['productos','fuentes','actualizaciones','config','publico'] loop
    execute format('drop policy if exists "habilitados usan %1$s" on public.%1$I', t);
    execute format('create policy "habilitados usan %1$s" on public.%1$I for all to authenticated using (public.autorizado()) with check (public.autorizado())', t);
  end loop;
end $$;

-- La lista pública se lee sin login (sólo trae precios de venta, nunca costos).
drop policy if exists "cualquiera lee la lista publica" on public.publico;
create policy "cualquiera lee la lista publica" on public.publico for select to anon using (id = 'lista');

-- Cada usuario habilitado puede ver la lista de usuarios; los cambios se hacen desde Supabase.
drop policy if exists "habilitados ven usuarios" on public.usuarios;
create policy "habilitados ven usuarios" on public.usuarios for select to authenticated using (public.autorizado());

-- Cambios parciales de un documento (por ejemplo marcar sin stock) sin pisar el resto.
create or replace function public.merge_doc(t text, doc_id text, patch jsonb) returns void
language plpgsql security invoker set search_path = public as $$
begin
  if t not in ('productos','fuentes','actualizaciones','config','publico') then
    raise exception 'tabla no permitida';
  end if;
  execute format('update public.%I set data = data || $1, updated_at = now() where id = $2', t) using patch, doc_id;
end $$;
revoke all on function public.merge_doc(text, text, jsonb) from public, anon;
grant execute on function public.merge_doc(text, text, jsonb) to authenticated;

-- Cambios en vivo entre computadoras.
do $$
declare t text;
begin
  foreach t in array array['productos','fuentes','actualizaciones','config'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- Permisos de acceso (los proyectos nuevos de Supabase no los dan solos).
-- Las reglas RLS siguen decidiendo QUIÉN ve qué: sólo los emails de "usuarios".
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.productos, public.fuentes, public.actualizaciones, public.config, public.publico to authenticated;
grant select on public.usuarios to authenticated;
grant select on public.publico to anon;
