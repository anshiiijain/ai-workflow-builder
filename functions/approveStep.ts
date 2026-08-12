import type { Request, Response } from 'express';
import { getStepRunWithOrg, getMembership, updateStepRun, updateRun, getOrderedSteps } from './lib/db.js';
import { runEngineExecute } from './lib/runEngine.js';

export default async function handler(req: Request, res: Response) {
  try {
    const { step_run_id } = req.body.input;
    const userId = req.body.session_variables['x-hasura-user-id'];

    const stepRun = await getStepRunWithOrg(step_run_id);
    if (!stepRun) return res.status(404).json({ message: 'step run not found' });
    if (stepRun.status !== 'awaiting_approval') {
      return res.status(400).json({ message: 'step is not awaiting approval' });
    }

    const role = await getMembership(stepRun.org_id, userId);
    if (!role || !['owner', 'editor'].includes(role)) {
      return res.status(403).json({ message: 'not authorized to approve this step' });
    }

    await updateStepRun(step_run_id, {
      status: 'completed', approved_by: userId, approved_at: new Date().toISOString(),
    });
    await updateRun(stepRun.workflow_run_id, { status: 'running' });

    // find the order of the step we just approved so the engine resumes after it
    // const runRes = await getOrderedSteps(stepRun.workflow_run.workflow?.id ?? '');
    // simplest robust approach: re-fetch run's workflow_id via stepRun.workflow_run_id chain
    //const workflowId = stepRun.workflow_run.workflow.org_id ? undefined : undefined;

    // NOTE: fetch workflow_id explicitly (kept separate for clarity/robustness)
    const wfId = await getWorkflowIdForRun(stepRun.workflow_run_id);
    // const approvedStep = (await getOrderedSteps(wfId)).find(
    //   (s: any) => s.id === (await getStepIdForStepRun(step_run_id))
    // );
    const stepId = await getStepIdForStepRun(step_run_id);

    const steps = await getOrderedSteps(wfId);

    const approvedStep = steps.find(
    (s: any) => s.id === stepId
    );

    runEngineExecute(stepRun.workflow_run_id, wfId, {
      resumeAfterOrder: approvedStep?.step_order ?? -1,
    }).catch((e) => console.error('resume error', e));

    return res.json({ status: 'resumed' });
  } catch (e: any) {
    console.error(e);
    return res.status(500).json({ message: e.message ?? 'internal error' });
  }
}

// small helpers kept local to avoid over-abstracting db.ts further
import { adminClient } from './lib/db.js';
import { gql } from 'graphql-request';

async function getWorkflowIdForRun(runId: string) {
  const q = gql`query ($id: uuid!) { workflow_runs_by_pk(id: $id) { workflow_id } }`;
  const data: any = await adminClient.request(q, { id: runId });
  return data.workflow_runs_by_pk.workflow_id as string;
}

async function getStepIdForStepRun(stepRunId: string) {
  const q = gql`query ($id: uuid!) { step_runs_by_pk(id: $id) { workflow_step_id } }`;
  const data: any = await adminClient.request(q, { id: stepRunId });
  return data.step_runs_by_pk.workflow_step_id as string;
}