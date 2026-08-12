import type { Request, Response } from 'express';
import crypto from 'crypto';
import { getWorkflow, getMembership, adminClient } from './lib/db.js';
import { gql } from 'graphql-request';

export default async function handler(req: Request, res: Response) {
  try {
    const { workflow_id, type, config } = req.body.input;
    const userId = req.body.session_variables['x-hasura-user-id'];

    const wf = await getWorkflow(workflow_id);
    if (!wf) return res.status(404).json({ message: 'workflow not found' });

    const role = await getMembership(wf.org_id, userId);
    if (!role || !['owner', 'editor'].includes(role)) {
      return res.status(403).json({ message: 'not authorized to edit this workflow' });
    }
    if (type === 'webhook' && role !== 'owner') {
      return res.status(403).json({ message: 'only an owner may add a webhook trigger' });
    }

    let webhookSecret: string | undefined;
    let webhookSecretHash: string | undefined;
    if (type === 'webhook') {
      webhookSecret = crypto.randomBytes(24).toString('hex');
      webhookSecretHash = crypto.createHash('sha256').update(webhookSecret).digest('hex');
    }

    const q = gql`
      mutation ($object: workflow_triggers_insert_input!) {
        insert_workflow_triggers_one(object: $object) { id }
      }
    `;
    const data: any = await adminClient.request(q, {
      object: { workflow_id, type, config, webhook_secret_hash: webhookSecretHash },
    });

    return res.json({ id: data.insert_workflow_triggers_one.id, webhook_secret: webhookSecret });
    // ^ return the PLAINTEXT secret once, here, so the UI can show it to the
    // user to copy — it is never stored or retrievable again after this.
  } catch (e: any) {
    console.error(e);
    return res.status(500).json({ message: e.message ?? 'internal error' });
  }
}