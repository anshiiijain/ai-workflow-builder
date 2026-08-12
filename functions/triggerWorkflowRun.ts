import type { Request, Response } from 'express';
import { getWorkflow, getMembership, getOrg, insertRun } from './lib/db.js';
import { runEngineExecute } from './lib/runEngine.js';

export default async function handler(req: Request, res: Response) {
  try {
    const { workflow_id } = req.body.input;
    const userId = req.body.session_variables['x-hasura-user-id'];

    const wf = await getWorkflow(workflow_id);
    if (!wf) return res.status(404).json({ message: 'workflow not found' });

    const role = await getMembership(wf.org_id, userId);
    if (!role || !['owner', 'editor'].includes(role)) {
      return res.status(403).json({ message: 'not authorized to trigger runs in this org' });
    }

    const org = await getOrg(wf.org_id);
    if (org.quota_used >= org.quota_limit) {
      return res.status(429).json({ message: 'quota exhausted for this org' });
    }

    const runId = await insertRun({ workflow_id, trigger_type: 'manual', triggered_by: userId });

    // fire-and-forget so the HTTP call returns fast; subscription carries the rest
    runEngineExecute(runId, workflow_id).catch((e) => console.error('run engine error', e));

    return res.json({ run_id: runId, status: 'running' });
  } catch (e: any) {
    console.error(e);
    return res.status(500).json({ message: e.message ?? 'internal error' });
  }
}