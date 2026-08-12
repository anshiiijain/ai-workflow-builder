import { gql } from '@apollo/client';

export const ORG_WORKFLOWS = gql`
  query OrgWorkflows($orgId: uuid!) {
    workflows(where: { org_id: { _eq: $orgId } }, order_by: { created_at: desc }) {
      id
      name
      workflow_steps(order_by: { step_order: asc }) { id type config step_order }
      workflow_triggers { id type config }
      workflow_runs(order_by: { started_at: desc }, limit: 1) { id status started_at completed_at }
    }
  }
`;

export const MY_MEMBERSHIPS = gql`
  query MyMemberships {
    org_members {
      role
      org { id name }
    }
  }
`;

export const CREATE_WORKFLOW = gql`
  mutation CreateWorkflow($org_id: uuid!, $name: String!) {
    insert_workflows_one(object: { org_id: $org_id, name: $name }) { id }
  }
`;

export const CREATE_STEP = gql`
  mutation CreateStep($workflow_id: uuid!, $type: String!, $config: json!, $step_order: Int!) {
    createWorkflowStep(workflow_id: $workflow_id, type: $type, config: $config, step_order: $step_order) {
      id
    }
  }
`;

export const CREATE_TRIGGER = gql`
  mutation CreateTrigger($workflow_id: uuid!, $type: String!, $config: json!) {
    createWorkflowTrigger(workflow_id: $workflow_id, type: $type, config: $config) {
      id
      webhook_secret
    }
  }
`;

export const TRIGGER_RUN = gql`
  mutation TriggerRun($workflow_id: uuid!) {
    triggerWorkflowRun(workflow_id: $workflow_id) { run_id status }
  }
`;

export const APPROVE_STEP = gql`
  mutation ApproveStep($step_run_id: uuid!) {
    approveStep(step_run_id: $step_run_id) { status }
  }
`;

export const STEP_PROGRESS_SUB = gql`
  subscription StepProgress($runId: uuid!) {
    step_runs(
  where: { workflow_run_id: { _eq: $runId } }
) {
      id
      status
      output
      error
      attempt_count
      approved_by
      workflow_step { type step_order }
    }
  }
`;

export const ORG_USAGE = gql`
  query OrgUsage($orgId: uuid!) {
    org_usage_stats(where: { org_id: { _eq: $orgId } }) {
      quota_used
      quota_limit
      avg_run_duration_seconds
      completed_runs
    }
  }
`;