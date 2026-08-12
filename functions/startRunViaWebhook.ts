import type { Request, Response } from 'express';
import crypto from 'crypto';
import { getWorkflow, getOrg, insertRun, getTriggerBySecret } from './lib/db.js';
import { runEngineExecute } from './lib/runEngine.js';

function hash(secret: string) {
  return crypto.createHash('sha256').update(secret).digest('hex');
}

export default async function handler(req: Request, res: Response) {
  try {
    const { workflow_id, secret } = req.body.input;

    const wf = await getWorkflow(workflow_id);
    if (!wf) return res.status(404).json({ message: 'workflow not found' });

    const trigger = await getTriggerBySecret(workflow_id);
    if (!trigger || trigger.webhook_secret_hash !== hash(secret)) {
      return res.status(403).json({ message: 'invalid webhook secret' });
    }

    const org = await getOrg(wf.org_id);
    if (org.quota_used >= org.quota_limit) {
      return res.status(429).json({ message: 'quota exhausted for this org' });
    }

    const runId = await insertRun({ workflow_id, trigger_type: 'webhook', triggered_by: null });
    runEngineExecute(runId, workflow_id).catch((e) => console.error('run engine error', e));

    return res.json({ run_id: runId, status: 'running' });
  } catch (e: any) {
    console.error(e);
    return res.status(500).json({ message: e.message ?? 'internal error' });
  }
}