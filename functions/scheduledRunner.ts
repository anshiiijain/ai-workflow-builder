import type { Request, Response } from 'express';
import { insertRun, getOrg, getWorkflow } from './lib/db.js';
import { runEngineExecute } from './lib/runEngine.js';

// Used two ways:
// 1. nhost Scheduled Function (cron) calling with a fixed workflow_id in env/config
// 2. Hasura Event Trigger on staging_events insert, forwarding the row's payload
export default async function handler(req: Request, res: Response) {
  try {
    const source = req.query.source as string | undefined;
    const workflowId =
      source === 'db_event'
        ? req.body.event?.data?.new?.workflow_id
        : process.env.SCHEDULED_WORKFLOW_ID;

    if (!workflowId) return res.status(400).json({ message: 'no workflow_id resolved' });

    const wf = await getWorkflow(workflowId);
    if (!wf) return res.status(404).json({ message: 'workflow not found' });

    const org = await getOrg(wf.org_id);
    if (org.quota_used >= org.quota_limit) {
      return res.status(429).json({ message: 'quota exhausted' });
    }

    const triggerType = source === 'db_event' ? 'database_event' : 'scheduled';
    const runId = await insertRun({ workflow_id: workflowId, trigger_type: triggerType, triggered_by: null });
    runEngineExecute(runId, workflowId).catch((e) => console.error(e));

    return res.json({ run_id: runId, status: 'running' });
  } catch (e: any) {
    console.error(e);
    return res.status(500).json({ message: e.message ?? 'internal error' });
  }
}