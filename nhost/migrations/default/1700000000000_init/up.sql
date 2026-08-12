create extension if not exists pgcrypto;

create type org_role as enum ('owner', 'editor', 'viewer');
create type step_type as enum ('llm_call','http_request','db_write','notify','conditional_branch','approval_gate');
create type trigger_type as enum ('manual','webhook','scheduled','database_event');
create type run_status as enum ('pending','running','paused','completed','failed');
create type step_status as enum ('pending','running','paused','awaiting_approval','completed','failed','skipped');

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  quota_limit int not null default 1000,
  quota_used int not null default 0,
  quota_period_start date not null default date_trunc('month', now()),
  created_at timestamptz not null default now()
);

create table org_members (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role org_role not null default 'viewer',
  created_at timestamptz not null default now(),
  unique (org_id, user_id)
);

create table workflows (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  description text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table workflow_steps (
  id uuid primary key default gen_random_uuid(),
  workflow_id uuid not null references workflows(id) on delete cascade,
  step_order int not null,
  type step_type not null,
  config jsonb not null default '{}',
  created_at timestamptz not null default now(),
  unique (workflow_id, step_order)
);

create table workflow_triggers (
  id uuid primary key default gen_random_uuid(),
  workflow_id uuid not null references workflows(id) on delete cascade,
  type trigger_type not null,
  config jsonb not null default '{}',
  webhook_secret_hash text,
  created_at timestamptz not null default now()
);

create table workflow_runs (
  id uuid primary key default gen_random_uuid(),
  workflow_id uuid not null references workflows(id) on delete cascade,
  status run_status not null default 'pending',
  trigger_type trigger_type not null,
  triggered_by uuid references auth.users(id),
  started_at timestamptz default now(),
  completed_at timestamptz
);

create table step_runs (
  id uuid primary key default gen_random_uuid(),
  workflow_run_id uuid not null references workflow_runs(id) on delete cascade,
  workflow_step_id uuid not null references workflow_steps(id) on delete cascade,
  status step_status not null default 'pending',
  input jsonb,
  output jsonb,
  error text,
  attempt_count int not null default 0,
  approved_by uuid references auth.users(id),
  approved_at timestamptz,
  started_at timestamptz default now(),
  completed_at timestamptz
);
create index on step_runs (workflow_run_id);

create table staging_events (
  id uuid primary key default gen_random_uuid(),
  workflow_id uuid not null references workflows(id),
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  workflow_run_id uuid references workflow_runs(id) on delete cascade,
  channel text not null default 'log',
  message text not null,
  created_at timestamptz not null default now()
);

create view org_usage_stats as
select
  o.id as org_id,
  o.quota_limit,
  o.quota_used,
  round(avg(extract(epoch from (wr.completed_at - wr.started_at))) filter (
    where wr.completed_at is not null
  ))::int as avg_run_duration_seconds,
  count(wr.id) filter (where wr.status = 'completed') as completed_runs
from organizations o
left join workflows w on w.org_id = o.id
left join workflow_runs wr on wr.workflow_id = w.id
group by o.id;

-- quota increment helper, called by the run engine at completion
create or replace function increment_org_quota(p_org_id uuid) returns void as $$
begin
  update organizations set quota_used = quota_used + 1 where id = p_org_id;
end;
$$ language plpgsql;