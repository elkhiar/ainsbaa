-- Notre Ain Sbaa / عين السبع ديالنا — schéma initial
-- Toute la lecture/écriture passe par le serveur de l'application (clé service_role).
-- RLS est activée sans politique publique : une clé "anon" divulguée ne donne accès à rien.

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Référentiels
-- ---------------------------------------------------------------------------
create type report_status as enum ('received', 'review', 'planned', 'intervention', 'resolved', 'out_of_scope');

create table categories (
  key   text primary key,
  sort  int  not null default 0
);

create table services (
  id      serial primary key,
  key     text unique not null,
  name_ar text not null,
  name_da text not null,
  name_fr text not null,
  active  boolean not null default true
);

-- Organismes externes (dossiers hors compétence)
create table external_bodies (
  id      serial primary key,
  name_ar text not null,
  name_fr text not null,
  active  boolean not null default true
);

-- Périmètre officiel de l'arrondissement (une seule ligne)
create table boundary (
  id   int primary key default 1 check (id = 1),
  geom geometry(MultiPolygon, 4326) not null,
  source text
);

create table zones (
  id      text primary key,
  num     int  not null,
  name_ar text not null,
  name_fr text not null,
  geom    geometry(MultiPolygon, 4326)
);
create index zones_geom_idx on zones using gist (geom);

-- ---------------------------------------------------------------------------
-- Agents (comptes Supabase Auth + profil)
-- ---------------------------------------------------------------------------
create table agents (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null,
  role       text not null default 'agent' check (role in ('admin', 'agent')),
  active     boolean not null default true,   -- false = déconnecté partout, accès refusé
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Signalements
-- ---------------------------------------------------------------------------
create table reports (
  id               uuid primary key default gen_random_uuid(),
  ref              text unique not null,
  category         text not null references categories (key),
  title            text not null check (char_length(title) between 3 and 120),
  description      text not null default '' check (char_length(description) <= 2000),
  landmark         text not null check (char_length(landmark) between 2 and 200),
  location         geometry(Point, 4326) not null,
  zone_id          text references zones (id),
  status           report_status not null default 'received',
  service_id       int references services (id),
  external_body_id int references external_bodies (id),
  duplicate_of     uuid references reports (id),
  hidden           boolean not null default false,
  public_message   text,                      -- dernière mise à jour publique (texte libre)
  public_message_key text,                    -- ou clé d'un message pré-rédigé (traduit dans l'app)
  confirmations    int not null default 0,
  -- données privées
  reporter_name    text check (char_length(reporter_name) <= 120),
  reporter_phone   text not null check (reporter_phone ~ '^\+212[5-7][0-9]{8}$'),
  consent          boolean not null check (consent),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  resolved_at      timestamptz
);
create index reports_location_idx on reports using gist (location);
create index reports_status_idx on reports (status);
create index reports_created_idx on reports (created_at desc);
create index reports_phone_idx on reports (reporter_phone);

create table report_photos (
  id          uuid primary key default gen_random_uuid(),
  report_id   uuid not null references reports (id) on delete cascade,
  storage_key text not null unique,
  kind        text not null default 'initial' check (kind in ('initial', 'after')),
  hidden      boolean not null default false,
  created_at  timestamptz not null default now()
);
create index report_photos_report_idx on report_photos (report_id);

-- Historique : changement d'état, d'affectation, note interne, doublon, masquage
create table report_events (
  id             bigserial primary key,
  report_id      uuid not null references reports (id) on delete cascade,
  kind           text not null check (kind in ('created', 'status', 'assign', 'note', 'duplicate', 'hide', 'unhide', 'photo_after')),
  old_status     report_status,
  new_status     report_status,
  service_id     int references services (id),
  public_message text,
  public_message_key text,
  internal_note  text,
  agent_id       uuid references agents (user_id),
  created_at     timestamptz not null default now()
);
create index report_events_report_idx on report_events (report_id, created_at);

create table confirmations (
  report_id  uuid not null references reports (id) on delete cascade,
  device_id  text not null,
  created_at timestamptz not null default now(),
  primary key (report_id, device_id)
);

create table content_flags (
  id         bigserial primary key,
  report_id  uuid not null references reports (id) on delete cascade,
  device_id  text not null,
  reason     text check (char_length(reason) <= 300),
  created_at timestamptz not null default now(),
  unique (report_id, device_id)
);

alter table categories      enable row level security;
alter table services        enable row level security;
alter table external_bodies enable row level security;
alter table boundary        enable row level security;
alter table zones           enable row level security;
alter table agents          enable row level security;
alter table reports         enable row level security;
alter table report_photos   enable row level security;
alter table report_events   enable row level security;
alter table confirmations   enable row level security;
alter table content_flags   enable row level security;

-- ---------------------------------------------------------------------------
-- Fonctions
-- ---------------------------------------------------------------------------

-- Référence INC-AAAA-XXXXXXXX, alphabet sans caractères ambigus (pas de 0/O, 1/I)
create or replace function gen_report_ref() returns text
language plpgsql volatile as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea := gen_random_bytes(8);
  out text := '';
begin
  for i in 0..7 loop
    out := out || substr(alphabet, (get_byte(bytes, i) % 32) + 1, 1);
  end loop;
  return 'INC-' || to_char(now() at time zone 'Africa/Casablanca', 'YYYY') || '-' || out;
end $$;

create or replace function is_inside_boundary(lat double precision, lng double precision) returns boolean
language sql stable as $$
  select exists (select 1 from boundary b where st_covers(b.geom, st_setsrid(st_makepoint(lng, lat), 4326)));
$$;

-- Création d'un signalement : contrôle du périmètre, quartier déduit, référence générée ici.
create or replace function create_report(
  p_category text, p_title text, p_description text, p_landmark text,
  p_lat double precision, p_lng double precision,
  p_name text, p_phone text, p_consent boolean
) returns table (id uuid, ref text)
language plpgsql volatile as $$
declare
  pt geometry := st_setsrid(st_makepoint(p_lng, p_lat), 4326);
  z  text;
  r  text;
  new_id uuid;
begin
  if not is_inside_boundary(p_lat, p_lng) then
    raise exception 'outside_boundary' using errcode = 'P0001';
  end if;
  select zz.id into z from zones zz where zz.geom is not null and st_covers(zz.geom, pt) limit 1;
  for attempt in 1..5 loop
    r := gen_report_ref();
    begin
      insert into reports (ref, category, title, description, landmark, location, zone_id, reporter_name, reporter_phone, consent)
      values (r, p_category, p_title, coalesce(p_description, ''), p_landmark, pt, z, nullif(trim(p_name), ''), p_phone, p_consent)
      returning reports.id into new_id;
      insert into report_events (report_id, kind, new_status) values (new_id, 'created', 'received');
      return query select new_id, r;
      return;
    exception when unique_violation then
      -- collision de référence : on retente
    end;
  end loop;
  raise exception 'ref_generation_failed';
end $$;

-- Signalements similaires : même catégorie, < 150 m, non résolus, visibles, pas des doublons
create or replace function nearby_similar(p_lat double precision, p_lng double precision, p_category text, p_radius_m int default 150)
returns table (ref text, title text, description text, status report_status, confirmations int, distance_m int, photo_key text)
language sql stable as $$
  select r.ref, r.title, r.description, r.status, r.confirmations,
         round(st_distance(r.location::geography, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography))::int,
         (select p.storage_key from report_photos p where p.report_id = r.id and not p.hidden and p.kind = 'initial' order by p.created_at limit 1)
  from reports r
  where r.category = p_category
    and r.status not in ('resolved', 'out_of_scope')
    and not r.hidden and r.duplicate_of is null
    and st_dwithin(r.location::geography, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography, p_radius_m)
  order by 6 asc
  limit 5;
$$;

-- Confirmation : une par appareil et par dossier. Renvoie le nouveau total (ou null si déjà confirmé).
create or replace function confirm_report(p_ref text, p_device text) returns int
language plpgsql volatile as $$
declare rid uuid; n int;
begin
  select id into rid from reports where ref = p_ref and not hidden;
  if rid is null then raise exception 'not_found' using errcode = 'P0002'; end if;
  insert into confirmations (report_id, device_id) values (rid, p_device) on conflict do nothing;
  if not found then return null; end if;
  update reports set confirmations = confirmations + 1 where id = rid returning confirmations into n;
  return n;
end $$;

-- Changement d'état / affectation par un agent, avec historique
create or replace function agent_update_report(
  p_ref text, p_agent uuid, p_status report_status, p_service_id int,
  p_external_body_id int, p_public_message text, p_public_message_key text, p_internal_note text
) returns void
language plpgsql volatile as $$
declare r reports%rowtype;
begin
  select * into r from reports where ref = p_ref for update;
  if r.id is null then raise exception 'not_found' using errcode = 'P0002'; end if;
  update reports set
    status = coalesce(p_status, status),
    service_id = coalesce(p_service_id, service_id),
    external_body_id = case when p_status = 'out_of_scope' then p_external_body_id else external_body_id end,
    public_message = case when p_public_message is not null or p_public_message_key is not null then p_public_message else public_message end,
    public_message_key = case when p_public_message is not null or p_public_message_key is not null then p_public_message_key else public_message_key end,
    resolved_at = case when p_status = 'resolved' and r.status <> 'resolved' then now()
                       when p_status is not null and p_status <> 'resolved' then null else resolved_at end,
    updated_at = now()
  where id = r.id;
  insert into report_events (report_id, kind, old_status, new_status, service_id, public_message, public_message_key, internal_note, agent_id)
  values (r.id,
          case when p_status is not null and p_status <> r.status then 'status'
               when p_service_id is not null and p_service_id is distinct from r.service_id then 'assign'
               else 'note' end,
          r.status, coalesce(p_status, r.status), coalesce(p_service_id, r.service_id),
          p_public_message, p_public_message_key, nullif(trim(p_internal_note), ''), p_agent);
end $$;

-- Vue publique : AUCUNE donnée privée (nom, téléphone) n'y figure.
create or replace view public_reports with (security_invoker = true) as
  select r.ref, r.category, r.title, r.description, r.landmark,
         st_y(r.location) as lat, st_x(r.location) as lng,
         r.zone_id, r.status, r.service_id, r.external_body_id,
         r.public_message, r.public_message_key, r.confirmations,
         r.created_at, r.updated_at, r.resolved_at,
         (select d.ref from reports d where d.id = r.duplicate_of) as duplicate_of_ref
  from reports r
  where not r.hidden;

-- Statistiques publiques (accueil) et tableau de bord
create or replace function public_stats() returns table (total bigint, resolved bigint, in_progress bigint, waiting bigint)
language sql stable as $$
  select count(*),
         count(*) filter (where status = 'resolved'),
         count(*) filter (where status in ('review', 'planned', 'intervention')),
         count(*) filter (where status = 'received')
  from reports where not hidden and duplicate_of is null;
$$;

create or replace function category_counts() returns table (category text, n bigint)
language sql stable as $$
  select category, count(*) from reports where not hidden and duplicate_of is null group by category;
$$;

-- ---------------------------------------------------------------------------
-- Données de référence
-- ---------------------------------------------------------------------------
insert into categories (key, sort) values
  ('road', 1), ('light', 2), ('clean', 3), ('green', 4), ('water', 5);

insert into services (key, name_ar, name_da, name_fr) values
  ('road',  'مصلحة الطرق',             'مصلحة الطرق',             'Service Voirie'),
  ('light', 'مصلحة الإنارة العمومية',   'مصلحة الإنارة العمومية',   'Service Éclairage public'),
  ('clean', 'مصلحة النظافة',           'مصلحة النظافة',           'Service Propreté'),
  ('green', 'مصلحة المساحات الخضراء',   'مصلحة المساحات الخضراء',   'Service Espaces verts'),
  ('water', 'مصلحة الماء والتطهير',     'مصلحة الماء والتطهير',     'Service Eau et assainissement');

-- Quartiers : les contours (geom) seront importés une fois validés par l'arrondissement.
insert into zones (id, num, name_ar, name_fr) values
  ('ain-sebaa', 1, 'عين السبع', 'Aïn Sebaâ'),
  ('beausite',  2, 'بوسيت', 'Beausite'),
  ('bel-air',   3, 'بيل إير', 'Bel Air'),
  ('chaabi',    4, 'الشعبي', 'Chaâbi'),
  ('dar-lamane', 5, 'دار لمان', 'Dar Lamane'),
  ('hay-smara', 6, 'حي السمارة', 'Hay Smara'),
  ('oukacha',   7, 'المنطقة الصناعية عكاشة', 'Zone Industrielle Oukacha');

-- GeoJSON pour la carte
create or replace function boundary_geojson() returns json
language sql stable as $$ select st_asgeojson(geom, 6)::json from boundary where id = 1; $$;
