-- LinkSpace : schéma complet (à coller dans Supabase > SQL Editor)
create extension if not exists citext;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, display_name text,
  role text not null default 'user' check (role in ('user','admin')),
  plan text not null default 'free' check (plan in ('free','premium')),
  created_at timestamptz not null default now()
);
create table public.pages (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  slug citext unique not null check (slug ~ '^[a-z0-9_-]{3,30}$'),
  title text, bio text, avatar_url text, banner_url text,
  theme jsonb not null default '{"preset":"default"}',
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.links (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  kind text not null default 'custom',
  label text not null check (char_length(label) between 1 and 80),
  url text not null check (url ~* '^(https?://|mailto:|tel:)'),
  position int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.page_views (
  id bigint generated always as identity primary key,
  page_id uuid not null references public.pages(id) on delete cascade,
  referrer text, created_at timestamptz not null default now()
);
create table public.link_clicks (
  id bigint generated always as identity primary key,
  link_id uuid not null references public.links(id) on delete cascade,
  page_id uuid not null references public.pages(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.subscriptions (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  stripe_customer_id text, stripe_subscription_id text,
  status text not null default 'inactive', current_period_end timestamptz
);
create index on public.pages(owner_id);
create index on public.links(page_id, position);
create index on public.page_views(page_id, created_at);
create index on public.link_clicks(page_id, created_at);

-- Helpers
create function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists(select 1 from profiles where id = auth.uid() and role = 'admin') $$;

-- Profil créé automatiquement à l'inscription
create function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as
$$ begin
  insert into profiles(id, email, display_name) values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email,'@',1)));
  return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Un utilisateur ne peut pas changer son rôle/plan
create function public.protect_profile() returns trigger language plpgsql security definer set search_path = public as
$$ begin
  if auth.role() <> 'service_role' and (new.role <> old.role or new.plan <> old.plan) then
    raise exception 'Modification interdite'; end if;
  return new; end $$;
create trigger protect_profile before update on public.profiles for each row execute function public.protect_profile();

-- Slugs réservés + limite 1 page en gratuit
create function public.check_page() returns trigger language plpgsql security definer set search_path = public as
$$ begin
  if new.slug::text in ('login','signup','dashboard','editor','settings','admin','pricing','api','auth','r','forgot-password','reset-password','_next') then
    raise exception 'Slug réservé'; end if;
  if tg_op = 'INSERT' and (select plan from profiles where id = new.owner_id) = 'free'
     and (select count(*) from pages where owner_id = new.owner_id) >= 1 then
    raise exception 'Le plan gratuit est limité à une page'; end if;
  return new; end $$;
create trigger check_page before insert or update of slug on public.pages for each row execute function public.check_page();

-- RLS
alter table profiles enable row level security;
alter table pages enable row level security;
alter table links enable row level security;
alter table page_views enable row level security;
alter table link_clicks enable row level security;
alter table subscriptions enable row level security;

create policy profiles_read on profiles for select using (id = auth.uid() or is_admin());
create policy profiles_update on profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy pages_public on pages for select using (is_published or owner_id = auth.uid() or is_admin());
create policy pages_insert on pages for insert with check (owner_id = auth.uid());
create policy pages_update on pages for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy pages_delete on pages for delete using (owner_id = auth.uid() or is_admin());

create policy links_public on links for select using (
  exists(select 1 from pages p where p.id = page_id and (p.owner_id = auth.uid() or (p.is_published and links.is_active))) or is_admin());
create policy links_write on links for all using (exists(select 1 from pages p where p.id = page_id and p.owner_id = auth.uid()))
  with check (exists(select 1 from pages p where p.id = page_id and p.owner_id = auth.uid()));

create policy views_owner on page_views for select using (exists(select 1 from pages p where p.id = page_id and p.owner_id = auth.uid()) or is_admin());
create policy clicks_owner on link_clicks for select using (exists(select 1 from pages p where p.id = page_id and p.owner_id = auth.uid()) or is_admin());
create policy subs_read on subscriptions for select using (user_id = auth.uid() or is_admin());

-- Enregistrement des stats (seul moyen d'écrire dans les tables de stats)
create function public.record_view(p_slug text, p_referrer text default null) returns void language sql security definer set search_path = public as
$$ insert into page_views(page_id, referrer) select id, left(p_referrer, 300) from pages where slug = p_slug and is_published $$;

create function public.track_click(p_link uuid) returns text language plpgsql security definer set search_path = public as
$$ declare v_url text; v_page uuid; begin
  select l.url, l.page_id into v_url, v_page from links l join pages p on p.id = l.page_id
   where l.id = p_link and l.is_active and p.is_published;
  if v_url is null then return null; end if;
  insert into link_clicks(link_id, page_id) values (p_link, v_page);
  return v_url; end $$;
grant execute on function public.record_view(text, text), public.track_click(uuid) to anon, authenticated;

-- Stockage des images (dossier = id utilisateur)
insert into storage.buckets(id, name, public) values ('media','media',true) on conflict do nothing;
create policy media_read on storage.objects for select using (bucket_id = 'media');
create policy media_write on storage.objects for insert to authenticated with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy media_update on storage.objects for update to authenticated using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
create policy media_delete on storage.objects for delete to authenticated using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
