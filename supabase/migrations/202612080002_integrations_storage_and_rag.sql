-- Migration 0007: External Calendar/Email Adapter Connections, Supabase Storage Knowledge Bucket,
-- vector(1536) pgvector HNSW Index + Hybrid Search RPC, and Rule-Based Escalation Metadata.

-- ---------------------------------------------------------------------------
-- 1. Adapter Integration Connections, Calendar Mappings & Busy Blocks
-- ---------------------------------------------------------------------------
create table if not exists public.integration_connections (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  provider_id uuid,
  category text not null check (category in ('calendar', 'email')),
  vendor text not null check (vendor in ('google_calendar', 'gmail')),
  account_email text not null default '',
  external_resource_id text not null default 'primary',
  external_resource_name text not null default 'Primary Calendar',
  access_token_enc text not null,
  refresh_token_enc text,
  token_expires_at timestamptz,
  sync_direction text not null default 'two_way' check (sync_direction in ('two_way', 'outbound_only')),
  sync_token text,
  metadata jsonb not null default '{}'::jsonb,
  last_synced_at timestamptz,
  last_error text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (clinic_id, category, vendor, external_resource_id),
  unique (clinic_id, id),
  foreign key (clinic_id, provider_id) references public.providers(clinic_id, id) on delete set null
);

create index if not exists idx_integration_connections_clinic
  on public.integration_connections (clinic_id, category, is_active);

create table if not exists public.calendar_event_mappings (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  connection_id uuid not null,
  appointment_id uuid not null,
  external_event_id text not null,
  last_synced_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (connection_id, appointment_id),
  foreign key (clinic_id, connection_id) references public.integration_connections(clinic_id, id) on delete cascade,
  foreign key (clinic_id, appointment_id) references public.appointments(clinic_id, id) on delete cascade
);

create table if not exists public.calendar_busy_blocks (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  connection_id uuid not null,
  provider_id uuid,
  external_event_id text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  summary_label text not null default 'External Calendar Busy',
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  unique (connection_id, external_event_id),
  foreign key (clinic_id, connection_id) references public.integration_connections(clinic_id, id) on delete cascade,
  foreign key (clinic_id, provider_id) references public.providers(clinic_id, id) on delete set null
);

create index if not exists idx_calendar_busy_blocks_lookup
  on public.calendar_busy_blocks (clinic_id, starts_at, ends_at);

drop trigger if exists trg_integration_connections_updated_at on public.integration_connections;
create trigger trg_integration_connections_updated_at
  before update on public.integration_connections
  for each row execute function public.set_updated_at();

drop trigger if exists trg_calendar_event_mappings_updated_at on public.calendar_event_mappings;
create trigger trg_calendar_event_mappings_updated_at
  before update on public.calendar_event_mappings
  for each row execute function public.set_updated_at();

drop trigger if exists trg_calendar_busy_blocks_updated_at on public.calendar_busy_blocks;
create trigger trg_calendar_busy_blocks_updated_at
  before update on public.calendar_busy_blocks
  for each row execute function public.set_updated_at();

-- Enable RLS on new operational tables (service_role & clinic admins/managers)
alter table public.integration_connections enable row level security;
alter table public.calendar_event_mappings enable row level security;
alter table public.calendar_busy_blocks enable row level security;

revoke all on public.integration_connections, public.calendar_event_mappings, public.calendar_busy_blocks from anon, authenticated;
grant select on public.calendar_busy_blocks to authenticated;
grant all on public.integration_connections, public.calendar_event_mappings, public.calendar_busy_blocks to service_role;

create policy "members_select_calendar_busy_blocks" on public.calendar_busy_blocks
  for select to authenticated
  using (private.is_active_clinic_member(clinic_id));

-- ---------------------------------------------------------------------------
-- 2. Supabase Storage Bucket for Uploaded Knowledge Base Files (PDF/Image/Text)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'clinic-knowledge-files',
  'clinic-knowledge-files',
  false,
  15728640,
  array[
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp',
    'text/plain',
    'text/markdown'
  ]::text[]
)
on conflict (id) do update
  set public = false,
      file_size_limit = 15728640,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- 3. Knowledge Sources Metadata, vector(1536) HNSW Index & Hybrid Search RPC
-- ---------------------------------------------------------------------------
alter table public.knowledge_sources
  add column if not exists source_type text not null default 'text'
    check (source_type in ('pdf', 'image', 'text', 'sanity')),
  add column if not exists category text not null default 'general'
    check (category in ('faq', 'services', 'policies', 'insurance', 'pre_post_op', 'general')),
  add column if not exists storage_bucket text,
  add column if not exists storage_path text,
  add column if not exists mime_type text,
  add column if not exists file_size_bytes integer,
  add column if not exists extracted_markdown text,
  add column if not exists uploaded_by_user_id uuid references auth.users(id);

-- Standardize embedding dimension to 1536 (OpenAI text-embedding-3-small / Gemini embedding)
delete from public.knowledge_chunks;

drop index if exists idx_knowledge_chunks_embedding_hnsw;

alter table public.knowledge_chunks
  alter column embedding type extensions.vector(1536);

create index idx_knowledge_chunks_embedding_hnsw
  on public.knowledge_chunks
  using hnsw (embedding extensions.vector_cosine_ops);

create or replace function public.match_clinic_knowledge(
  p_clinic_id uuid,
  p_locale text,
  p_query_text text,
  p_query_embedding extensions.vector(1536),
  p_match_count integer default 5,
  p_min_similarity double precision default 0.20
)
returns table (
  chunk_id uuid,
  source_id uuid,
  source_key text,
  locale text,
  category text,
  title text,
  source_url text,
  heading text,
  content text,
  similarity double precision,
  keyword_rank double precision,
  score double precision
)
language sql
stable
security definer
set search_path = public, extensions
as $$
  with candidate_chunks as (
    select
      kc.id as chunk_id,
      ks.id as source_id,
      ks.source_key,
      kc.locale,
      ks.category,
      ks.title,
      ks.source_url,
      kc.heading,
      kc.content,
      (1 - (kc.embedding <=> p_query_embedding))::double precision as similarity,
      coalesce(
        ts_rank_cd(kc.fts, websearch_to_tsquery('simple', coalesce(p_query_text, ''))),
        0
      )::double precision as keyword_rank
    from public.knowledge_chunks kc
    join public.knowledge_sources ks
      on ks.id = kc.source_id
     and ks.clinic_id = kc.clinic_id
    where kc.clinic_id = p_clinic_id
      and kc.is_active = true
      and ks.is_active = true
      and ks.approval_status = 'approved'
      and kc.locale in (coalesce(p_locale, 'en'), 'en')
  ),
  ranked as (
    select
      c.*,
      (
        (case when c.locale = coalesce(p_locale, 'en') then 0.05 else 0.0 end)
        + (0.75 * greatest(c.similarity, 0))
        + (0.25 * least(c.keyword_rank, 1.0))
      ) as score
    from candidate_chunks c
    where c.similarity >= p_min_similarity
       or c.keyword_rank > 0.05
  )
  select
    r.chunk_id,
    r.source_id,
    r.source_key,
    r.locale,
    r.category,
    r.title,
    r.source_url,
    r.heading,
    r.content,
    r.similarity,
    r.keyword_rank,
    r.score
  from ranked r
  order by r.score desc, r.similarity desc
  limit greatest(1, least(coalesce(p_match_count, 5), 20));
$$;

revoke all on function public.match_clinic_knowledge(uuid, text, text, extensions.vector, integer, double precision) from public, anon, authenticated;
grant execute on function public.match_clinic_knowledge(uuid, text, text, extensions.vector, integer, double precision) to service_role;

-- ---------------------------------------------------------------------------
-- 4. Escalation Rule & Conversation Tracking on support_cases
-- ---------------------------------------------------------------------------
alter table public.support_cases
  add column if not exists conversation_id uuid,
  add column if not exists escalation_rule text,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

alter table public.support_cases
  drop constraint if exists support_cases_conversation_fkey;

alter table public.support_cases
  add constraint support_cases_conversation_fkey
  foreign key (clinic_id, conversation_id) references public.conversations(clinic_id, id) on delete set null;

create index if not exists idx_support_cases_conversation
  on public.support_cases (clinic_id, conversation_id)
  where conversation_id is not null;
