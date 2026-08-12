import type { Request, Response } from 'express';
import { getWorkflow, getMembership, adminClient } from './lib/db.js';
import { gql } from 'graphql-request';

const OWNER_ONLY_TYPES = new Set(['db_write', 'notify']);

export default async function handler(req: Request, res: Response) {
  try {
    const { workflow_id, type, config, step_order } = req.body.input;
    const userId = req.body.session_variables['x-hasura-user-id'];

    const wf = await getWorkflow(workflow_id);
    if (!wf) return res.status(404).json({ message: 'workflow not found' });

    const role = await getMembership(wf.org_id, userId);
    if (!role || !['owner', 'editor'].includes(role)) {
      return res.status(403).json({ message: 'not authorized to edit this workflow' });
    }
    if (OWNER_ONLY_TYPES.has(type) && role !== 'owner') {
      return res.status(403).json({ message: `only an owner may add a ${type} step` });
    }

    const q = gql`
      mutation ($object: workflow_steps_insert_input!) {
        insert_workflow_steps_one(object: $object) { id }
      }
    `;
    const data: any = await adminClient.request(q, {
      object: { workflow_id, type, config, step_order },
    });
    return res.json({ id: data.insert_workflow_steps_one.id });
  } catch (e: any) {
    console.error(e);
    return res.status(500).json({ message: e.message ?? 'internal error' });
  }
}