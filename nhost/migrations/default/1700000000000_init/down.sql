drop function if exists increment_org_quota;
drop view if exists org_usage_stats;
drop table if exists notifications, staging_events, step_runs, workflow_runs,
  workflow_triggers, workflow_steps, workflows, org_members, organizations;
drop type if exists step_status, run_status, trigger_type, step_type, org_role;