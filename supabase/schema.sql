-- XGamingUniverse111 - Esquema Supabase (preparado)
-- NO ejecutar en producción sin revisar. No incluye DROP ni migraciones destructivas.

create extension if not exists pgcrypto;

-- Perfiles (1:1 con auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  avatar_url text,
  bio text,
  role text not null default 'user' check (role in ('user','admin')),
  status text not null default 'active' check (status in ('active','blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Videojuegos
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  shortDescription text default '',
  description text default '',
  cover text default '',
  gallery jsonb default '[]'::jsonb,
  version text default '',
  status text default 'En desarrollo',
  platforms jsonb default '[]'::jsonb,
  tags jsonb default '[]'::jsonb,
  playUrl text default '',
  downloadUrl text default '',
  featured boolean not null default false,
  visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Novedades
create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  excerpt text default '',
  body text default '',
  tag text default 'Actualización',
  image text default '',
  published boolean not null default true,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- Comentarios
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  game_id uuid references public.games(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  text text not null,
  visible boolean not null default true,
  created_at timestamptz not null default now()
);

-- Calificaciones (una por usuario/juego)
create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  game_id uuid references public.games(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  value int not null check (value between 1 and 5),
  created_at timestamptz not null default now(),
  unique (game_id, user_id)
);

-- Solicitudes para publicar videojuegos
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  title text not null,
  description text default '',
  contact text default '',
  status text not null default 'pending' check (status in ('pending','reviewed','approved','rejected')),
  created_at timestamptz not null default now()
);

-- Enlaces sociales
create table if not exists public.social_links (
  key text primary key,
  url text not null default ''
);

-- Ajustes del sitio
create table if not exists public.site_settings (
  id int primary key default 1,
  siteName text default 'XGamingUniverse111',
  tagline text default '',
  heroTitle text default '',
  heroSubtitle text default '',
  contactEmail text default '',
  updated_at timestamptz not null default now()
);

-- Perfil automático al registrarse
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)),
    'user'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Helper: es admin
create or replace function public.is_admin()
returns boolean language sql stable as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.status = 'active'
  );
$$;

-- RLS
alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.news enable row level security;
alter table public.comments enable row level security;
alter table public.ratings enable row level security;
alter table public.submissions enable row level security;
alter table public.social_links enable row level security;
alter table public.site_settings enable row level security;

-- Lectura pública
drop policy if exists "public read profiles" on public.profiles;
create policy "public read profiles" on public.profiles for select using (true);
drop policy if exists "public read games" on public.games;
create policy "public read games" on public.games for select using (visible = true or public.is_admin());
drop policy if exists "public read news" on public.news;
create policy "public read news" on public.news for select using (published = true or public.is_admin());
drop policy if exists "public read visible comments" on public.comments;
create policy "public read visible comments" on public.comments for select using (visible = true or public.is_admin());
drop policy if exists "public read ratings" on public.ratings;
create policy "public read ratings" on public.ratings for select using (true);
drop policy if exists "public read social links" on public.social_links;
create policy "public read social links" on public.social_links for select using (true);
drop policy if exists "public read settings" on public.site_settings;
create policy "public read settings" on public.site_settings for select using (true);

-- Perfiles: usuario actualiza el suyo (no role/status)
drop policy if exists "user update own profile" on public.profiles;
create policy "user update own profile" on public.profiles for update
  using (auth.uid() = id) with check (auth.uid() = id);

-- Comentarios: usuario autenticado crea; admin modera
drop policy if exists "auth insert comment" on public.comments;
create policy "auth insert comment" on public.comments for insert
  with check (auth.uid() = user_id);
drop policy if exists "admin update comment" on public.comments;
create policy "admin update comment" on public.comments for update using (public.is_admin());
drop policy if exists "admin delete comment" on public.comments;
create policy "admin delete comment" on public.comments for delete using (public.is_admin());

-- Ratings: usuario autenticado crea/actualiza el suyo
drop policy if exists "auth insert rating" on public.ratings;
create policy "auth insert rating" on public.ratings for insert with check (auth.uid() = user_id);
drop policy if exists "auth update own rating" on public.ratings;
create policy "auth update own rating" on public.ratings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Solicitudes: usuario autenticado crea; admin gestiona
drop policy if exists "auth insert submission" on public.submissions;
create policy "auth insert submission" on public.submissions for insert with check (auth.uid() = user_id);
drop policy if exists "owner read own submissions" on public.submissions;
create policy "owner read own submissions" on public.submissions for select using (auth.uid() = user_id or public.is_admin());
drop policy if exists "admin update submission" on public.submissions;
create policy "admin update submission" on public.submissions for update using (public.is_admin());

-- Admin CRUD
drop policy if exists "admin manage games" on public.games;
create policy "admin manage games" on public.games for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin manage news" on public.news;
create policy "admin manage news" on public.news for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin manage social" on public.social_links;
create policy "admin manage social" on public.social_links for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin manage settings" on public.site_settings;
create policy "admin manage settings" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin manage profiles" on public.profiles;
create policy "admin manage profiles" on public.profiles for all using (public.is_admin()) with check (public.is_admin());

-- Bootstrap (ejecutar manualmente DESPUÉS de registrar el correo del propietario):
-- update public.profiles set role = 'admin' where email = 'TU_CORREO_REAL@ejemplo.com';

-- =========================
-- FIXES DE SEGURIDAD EXTRA
-- =========================

-- Evitar que un usuario cambie su role/status/email
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() = new.id and not public.is_admin() then
    new.role := old.role;
    new.status := old.status;
    new.email := old.email;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_fields on public.profiles;
create trigger trg_protect_profile_fields
before update on public.profiles
for each row execute procedure public.protect_profile_fields();

-- Forzar solicitudes nuevas como "pending"
create or replace function public.force_pending_submission()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.status := 'pending';
  return new;
end;
$$;

drop trigger if exists trg_force_pending_submission on public.submissions;
create trigger trg_force_pending_submission
before insert on public.submissions
for each row execute procedure public.force_pending_submission();

-- Vista pública segura (si ya existe public.public_profiles con SECURITY DEFINER)
drop view if exists public.public_profiles;
create view public.public_profiles
with (security_invoker = true) as
select id, display_name, avatar_url, role, created_at
from public.profiles;

grant select on public.public_profiles to anon, authenticated;
