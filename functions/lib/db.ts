import { GraphQLClient, gql } from 'graphql-request';

const endpoint = process.env.HASURA_GRAPHQL_GRAPHQL_URL!;
const adminSecret = process.env.NHOST_ADMIN_SECRET!;

export const adminClient = new GraphQLClient(endpoint, {
  headers: { 'x-hasura-admin-secret': adminSecret },
});

export async function getMembership(orgId: string, userId: string) {
  const q = gql`
    query ($org_id: uuid!, $user_id: uuid!) {
      org_members(where: { org_id: { _eq: $org_id }, user_id: { _eq: $user_id } }) {
        role
      }
    }
  `;
  const data: any = await adminClient.request(q, { org_id: orgId, user_id: userId });
  return data.org_members[0]?.role as 'owner' | 'editor' | 'viewer' | undefined;
}

export async function getWorkflow(workflowId: string) {
  const q = gql`
    query ($id: uuid!) {
      workflows_by_pk(id: $id) { id org_id }
    }
  `;
  const data: any = await adminClient.request(q, { id: workflowId });
  return data.workflows_by_pk;
}

export async function getOrg(orgId: string) {
  const q = gql`
    query ($id: uuid!) {
      organizations_by_pk(id: $id) { id quota_used quota_limit }
    }
  `;
  const data: any = await adminClient.request(q, { id: orgId });
  return data.organizations_by_pk;
}

export async function incrementQuota(orgId: string) {
  const q = gql`
    mutation ($org_id: uuid!) {
      update_organizations_by_pk(pk_columns: { id: $org_id }, _inc: { quota_used: 1 }) { id }
    }
  `;
  await adminClient.request(q, { org_id: orgId });
}

export async function insertRun(input: {
  workflow_id: string; trigger_type: string; triggered_by?: string | null;
}) {
  const q = gql`
    mutation ($object: workflow_runs_insert_input!) {
      insert_workflow_runs_one(object: $object) { id }
    }
  `;
  const data: any = await adminClient.request(q, {
    object: { ...input, status: 'running' },
  });
  return data.insert_workflow_runs_one.id as string;
}

export async function updateRun(runId: string, patch: Record<string, any>) {
  const q = gql`
    mutation ($id: uuid!, $patch: workflow_runs_set_input!) {
      update_workflow_runs_by_pk(pk_columns: { id: $id }, _set: $patch) { id }
    }
  `;
  await adminClient.request(q, { id: runId, patch });
}

export async function getOrderedSteps(workflowId: string) {
  const q = gql`
    query ($workflow_id: uuid!) {
      workflow_steps(
        where: { workflow_id: { _eq: $workflow_id } }
        order_by: { step_order: asc }
      ) { id type config step_order }
    }
  `;
  const data: any = await adminClient.request(q, { workflow_id: workflowId });
  return data.workflow_steps;
}

export async function createStepRun(runId: string, stepId: string, status: string) {
  const q = gql`
    mutation ($object: step_runs_insert_input!) {
      insert_step_runs_one(object: $object) { id }
    }
  `;
  const data: any = await adminClient.request(q, {
    object: { workflow_run_id: runId, workflow_step_id: stepId, status },
  });
  return data.insert_step_runs_one.id as string;
}

export async function updateStepRun(id: string, patch: Record<string, any>) {
  const q = gql`
    mutation ($id: uuid!, $patch: step_runs_set_input!) {
      update_step_runs_by_pk(pk_columns: { id: $id }, _set: $patch) { id }
    }
  `;
  await adminClient.request(q, { id, patch });
}

export async function getLastCompletedOutput(runId: string) {
  const q = gql`
    query ($run_id: uuid!) {
      step_runs(
        where: { workflow_run_id: { _eq: $run_id }, status: { _eq: "completed" } }
        order_by: { completed_at: desc }
        limit: 1
      ) { output }
    }
  `;
  const data: any = await adminClient.request(q, { run_id: runId });
  return data.step_runs[0]?.output ?? null;
}

export async function getStepRunWithOrg(stepRunId: string) {
  const q = gql`
    query ($id: uuid!) {
      step_runs_by_pk(id: $id) {
        id status workflow_run_id
        workflow_run { workflow { org_id } }
      }
    }
  `;
  const data: any = await adminClient.request(q, { id: stepRunId });
  const sr = data.step_runs_by_pk;
  if (!sr) return null;
  return { ...sr, org_id: sr.workflow_run.workflow.org_id };
}

export async function getTriggerBySecret(workflowId: string) {
  const q = gql`
    query ($workflow_id: uuid!) {
      workflow_triggers(
        where: { workflow_id: { _eq: $workflow_id }, type: { _eq: "webhook" } }
      ) { id webhook_secret_hash }
    }
  `;
  const data: any = await adminClient.request(q, { workflow_id: workflowId });
  return data.workflow_triggers[0];
}

export async function insertNotification(runId: string, message: string) {
  const q = gql`
    mutation ($object: notifications_insert_input!) {
      insert_notifications_one(object: $object) { id }
    }
  `;
  await adminClient.request(q, { object: { workflow_run_id: runId, message, channel: 'log' } });
}