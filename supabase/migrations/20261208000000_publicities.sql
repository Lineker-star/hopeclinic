-- Publicities: advert pop-ups created and managed from Admin → Publicities.
-- Server-only tables (read through /api/publicities, written through /api/admin/publicities).

create table if not exists public.publicities (
  id          uuid primary key default gen_random_uuid(),
  name        text not null default 'Untitled publicity',
  status      text not null default 'draft' check (status in ('draft', 'active', 'paused')),
  priority    integer not null default 100,
  start_date  date,
  end_date    date,
  version     integer not null default 1,
  content     jsonb not null default '{}'::jsonb,
  buttons     jsonb not null default '{}'::jsonb,
  design      jsonb not null default '{}'::jsonb,
  rules       jsonb not null default '{}'::jsonb,
  views       integer not null default 0,
  clicks      integer not null default 0,
  closes      integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists publicities_status_idx on public.publicities (status, end_date);

-- Daily counters for the admin charts
create table if not exists public.publicity_stats (
  publicity_id uuid not null references public.publicities(id) on delete cascade,
  day          date not null,
  views        integer not null default 0,
  clicks       integer not null default 0,
  closes       integer not null default 0,
  primary key (publicity_id, day)
);

alter table public.publicities enable row level security;
alter table public.publicity_stats enable row level security;
revoke all on public.publicities from anon, authenticated;
revoke all on public.publicity_stats from anon, authenticated;

-- Atomic counter (called by the server with the service key)
create or replace function public.track_publicity(p_id uuid, p_kind text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare d date := (now() at time zone 'Africa/Douala')::date;
begin
  if p_kind not in ('view', 'click', 'close') then return; end if;
  update public.publicities set
    views  = views  + (p_kind = 'view')::int,
    clicks = clicks + (p_kind = 'click')::int,
    closes = closes + (p_kind = 'close')::int
  where id = p_id;
  if not found then return; end if;
  insert into public.publicity_stats as s (publicity_id, day, views, clicks, closes)
  values (p_id, d, (p_kind = 'view')::int, (p_kind = 'click')::int, (p_kind = 'close')::int)
  on conflict (publicity_id, day) do update set
    views  = s.views  + excluded.views,
    clicks = s.clicks + excluded.clicks,
    closes = s.closes + excluded.closes;
end $$;
revoke all on function public.track_publicity(uuid, text) from public, anon, authenticated;
grant execute on function public.track_publicity(uuid, text) to service_role;

-- Rotation settings (public, read by the website)
insert into public.site_settings (key, value)
values ('publicity_settings', '{"enabled": true, "mode": "sequence", "gap_seconds": 20, "carousel_seconds": 8, "max_per_visit": 0, "wait_for_main_campaign": true, "show_reopen_button": true}'::jsonb)
on conflict (key) do nothing;

-- December 2026 flyers
insert into public.publicities (name, status, priority, start_date, end_date, content, buttons, design, rules)
select 'Campagne de Gériatrie (4–8 déc. 2026)', 'active', 10, '2026-12-04', '2026-12-08',
  jsonb_build_object(
    'kicker', 'CMFI · Hope Clinic · en partenariat avec FESIDEV',
    'title', 'Campagne de', 'title_accent', 'Gériatrie',
    'subtitle', 'Examens complémentaires et médicaments à moindre coût.',
    'body', 'Une campagne dédiée aux personnes âgées : consultations, bilans de santé et visites à domicile.',
    'bullets', jsonb_build_array('Visites à domicile', 'Consultation gériatrique', 'Bilan de santé', 'Activités d’éveil'),
    'date_text', 'Du 04 au 08 décembre 2026', 'time_text', '', 'place_text', 'Koumé, Bertoua – Cameroun',
    'note', 'Les consultations se feront sur rendez-vous.',
    'image_url', '/images/campaign/campagne-geriatrie-dec-2026.webp',
    'image_alt', 'Affiche de la Campagne de Gériatrie, du 4 au 8 décembre 2026 à Koumé, Bertoua',
    'image_ratio', 1.42),
  jsonb_build_object(
    'cta_label', 'Prendre rendez-vous', 'cta_url', '/booking?department=internal-medicine',
    'phone', '+237 699 42 86 41', 'whatsapp', '+237 679 42 41 30',
    'whatsapp_message', 'Bonjour Hope Clinic, je souhaite un rendez-vous pour la Campagne de Gériatrie.',
    'show_share', true, 'show_directions', true, 'directions_query', 'Hope Clinic Koumé, Bertoua'),
  jsonb_build_object('layout', 'flyer', 'theme', 'burgundy', 'accent', '', 'effect', 'slide-up', 'position', 'left',
    'shine', true, 'particles', false, 'pulse_cta', true, 'glow', true, 'float_image', false, 'countdown', true, 'date_seal', false),
  jsonb_build_object('frequency', 'session', 'delay_seconds', 4, 'auto_close_seconds', 0, 'dismissible', true,
    'pages', 'all', 'page_paths', jsonb_build_array(), 'exclude_booking', true, 'audience', 'all', 'device', 'all',
    'language', 'all', 'promote_before_days', 3)
where not exists (select 1 from public.publicities where name like 'Campagne de Gériatrie%');

insert into public.publicities (name, status, priority, start_date, end_date, content, buttons, design, rules)
select 'Dépistage précoce des maladies gynécologiques (6–10 déc. 2026)', 'active', 20, '2026-12-06', '2026-12-10',
  jsonb_build_object(
    'kicker', '24e Campagne Internationale de Santé',
    'title', 'Dépistage précoce des', 'title_accent', 'maladies gynécologiques',
    'subtitle', 'Pourquoi se faire dépister ?',
    'body', '',
    'bullets', jsonb_build_array(
      'Détecter tôt les cancers du col de l’utérus, du sein, de la prostate et d’autres organes génitaux',
      'Identifier et traiter les infections gynécologiques (femme et homme)',
      'Prévenir les complications et préserver la fertilité',
      'Assurer une meilleure santé sexuelle et reproductive'),
    'date_text', 'Du 06 au 10 décembre 2026', 'time_text', '08h00 – 16h00',
    'place_text', 'Hope Clinic Bertoua (24e Campagne)', 'note', '',
    'image_url', '/images/campaign/depistage-gynecologique-dec-2026.webp',
    'image_alt', 'Affiche du dépistage précoce des maladies gynécologiques, du 6 au 10 décembre 2026 à Hope Clinic Bertoua',
    'image_ratio', 0.8),
  jsonb_build_object(
    'cta_label', 'Réserver mon dépistage', 'cta_url', '/booking?department=gynecology',
    'phone', '+237 650 441 422', 'whatsapp', '+237 679 424 130',
    'whatsapp_message', 'Bonjour Hope Clinic, je souhaite un rendez-vous pour le dépistage gynécologique (6–10 décembre).',
    'show_share', true, 'show_directions', true, 'directions_query', 'Hope Clinic Koumé, Bertoua'),
  jsonb_build_object('layout', 'split', 'theme', 'sunshine', 'accent', '', 'effect', 'zoom', 'position', 'left',
    'shine', true, 'particles', true, 'pulse_cta', true, 'glow', true, 'float_image', true, 'countdown', true, 'date_seal', true),
  jsonb_build_object('frequency', 'session', 'delay_seconds', 4, 'auto_close_seconds', 0, 'dismissible', true,
    'pages', 'all', 'page_paths', jsonb_build_array(), 'exclude_booking', true, 'audience', 'all', 'device', 'all',
    'language', 'all', 'promote_before_days', 3)
where not exists (select 1 from public.publicities where name like 'Dépistage précoce%');
