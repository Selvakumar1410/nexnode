-- NexNode PostgreSQL + pgvector Schema (Supabase-ready with RLS)
create schema if not exists extensions;
create extension if not exists vector with schema extensions;

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default 'Candidate',
  email text,
  whatsapp_number text,
  whatsapp_opt_in boolean not null default false,
  timezone text not null default 'Asia/Kolkata',
  strictness_mode text not null default 'balanced' check (strictness_mode in ('balanced', 'hardcore')),
  current_streak integer not null default 0,
  skips_used_this_week integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.roadmaps (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  prep_mode text not null default 'company',
  target_company text not null,
  target_role text not null,
  total_days integer not null default 21,
  interview_date date not null,
  daily_start_time time not null default '19:00',
  daily_duration_mins integer not null default 90,
  experience_level text,
  focus_notes text,
  ai_plan_json jsonb,
  status text not null default 'active' check (status in ('active', 'completed', 'paused')),
  created_at timestamptz not null default now()
);

create table if not exists public.roadmap_nodes (
  id uuid primary key default gen_random_uuid(),
  roadmap_id uuid not null references public.roadmaps(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  node_number integer not null,
  title text not null,
  subtitle text not null default '',
  concepts_json jsonb not null default '[]'::jsonb,
  problems_json jsonb not null default '[]'::jsonb,
  is_boss_node boolean not null default false,
  is_final_node boolean not null default false,
  estimated_mins integer not null default 90,
  scheduled_date_label text not null default '',
  recovery_challenge_json jsonb,
  status text not null default 'locked' check (status in ('locked', 'active', 'completed', 'frozen')),
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  gate_score integer,
  unlocked_at timestamptz,
  unique (roadmap_id, node_number)
);

create table if not exists public.gate_evaluations (
  id uuid primary key default gen_random_uuid(),
  node_id uuid not null references public.roadmap_nodes(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  questions_json jsonb not null,
  user_answers_json jsonb not null,
  ai_feedback jsonb not null,
  passed boolean not null default false,
  score integer,
  attempt_number integer not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.weakness_memory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  topic_tag text not null,
  mistake_summary text not null,
  embedding extensions.vector(1536),
  mastered boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_roadmaps_user on public.roadmaps(user_id);
create index if not exists idx_roadmap_nodes_roadmap on public.roadmap_nodes(roadmap_id, node_number);
create index if not exists idx_roadmap_nodes_user on public.roadmap_nodes(user_id);
create index if not exists idx_gate_evaluations_node on public.gate_evaluations(node_id);
create index if not exists idx_gate_evaluations_user on public.gate_evaluations(user_id);
create index if not exists idx_weakness_memory_user on public.weakness_memory(user_id, mastered);

-- Row Level Security
alter table public.users enable row level security;
alter table public.roadmaps enable row level security;
alter table public.roadmap_nodes enable row level security;
alter table public.gate_evaluations enable row level security;
alter table public.weakness_memory enable row level security;

create policy "users_select_own" on public.users for select to authenticated using ((select auth.uid()) = id);
create policy "users_insert_own" on public.users for insert to authenticated with check ((select auth.uid()) = id);
create policy "users_update_own" on public.users for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "roadmaps_all_own" on public.roadmaps for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "roadmap_nodes_all_own" on public.roadmap_nodes for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "gate_evaluations_all_own" on public.gate_evaluations for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "weakness_memory_all_own" on public.weakness_memory for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
