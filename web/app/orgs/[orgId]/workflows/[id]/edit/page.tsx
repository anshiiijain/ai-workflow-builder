'use client';

import { use, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client';
import { ORG_WORKFLOWS, CREATE_STEP, CREATE_TRIGGER } from '@/lib/graphql';
import { RoleGate } from '@/components/RoleGate';

const STEP_TYPES = [
  'llm_call',
  'http_request',
  'db_write',
  'notify',
  'conditional_branch',
  'approval_gate',
];

const TRIGGER_TYPES = [
  'manual',
  'webhook',
  'scheduled',
  'database_event',
];

export default function EditWorkflowPage({
  params,
}: {
  params: Promise<{ orgId: string; id: string }>;
}) {
  const { orgId, id } = use(params);
  const { data, refetch } = useQuery(ORG_WORKFLOWS, { variables: { orgId } });
  const workflow = data?.workflows.find((w: any) => w.id === id);

  const [createStep] = useMutation(CREATE_STEP);
  const [createTrigger] = useMutation(CREATE_TRIGGER);
  const [stepType, setStepType] = useState('llm_call');
  const [config, setConfig] = useState('{}');
  const [triggerType, setTriggerType] = useState('manual');
  const [webhookSecret, setWebhookSecret] = useState<string | null>(null);

  if (!workflow) return <div className="p-6">Loading…</div>;

  return (
    <RoleGate orgId={orgId} allow={['owner', 'editor']}>
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <h1 className="text-xl font-semibold">{workflow.name}</h1>

        <section>
          <h2 className="font-medium mb-2">Steps</h2>
          <ol className="space-y-1 mb-3">
            {workflow.workflow_steps.map((s: any) => (
              <li key={s.id} className="text-sm border rounded p-2">
                #{s.step_order} {s.type} — <code className="text-xs">{JSON.stringify(s.config)}</code>
              </li>
            ))}
          </ol>
          <div className="space-y-2">
            <select className="border p-2 w-full" value={stepType} onChange={(e) => setStepType(e.target.value)}>
              {STEP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <textarea className="border p-2 w-full font-mono text-xs" rows={3}
              value={config} onChange={(e) => setConfig(e.target.value)}
              placeholder='e.g. {"prompt":"Classify sentiment: {{prev.text}}"}' />
            <button className="bg-black text-white px-4 py-2 rounded" onClick={async () => {
              try {
                const parsed = JSON.parse(config);
                const nextOrder = workflow.workflow_steps.length
                  ? Math.max(...workflow.workflow_steps.map((s: any) => s.step_order)) + 1 : 1;
                await createStep({ variables: { workflow_id: id, type: stepType, config: parsed, step_order: nextOrder } });
                refetch();
              } catch (e: any) {
                alert(e.message);
              }
            }}>Add step</button>
          </div>
        </section>

        <section>
          <h2 className="font-medium mb-2">Triggers</h2>
          <ul className="space-y-1 mb-3 text-sm">
            {workflow.workflow_triggers.map((t: any) => (
              <li key={t.id} className="border rounded p-2">{t.type}</li>
            ))}
          </ul>
          <div className="flex gap-2">
            <select className="border p-2" value={triggerType} onChange={(e) => setTriggerType(e.target.value)}>
              {TRIGGER_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <button className="bg-black text-white px-4 rounded" onClick={async () => {
              const res = await createTrigger({ variables: { workflow_id: id, type: triggerType, config: {} } });
              if (res.data.createWorkflowTrigger.webhook_secret) {
                setWebhookSecret(res.data.createWorkflowTrigger.webhook_secret);
              }
              refetch();
            }}>Add trigger</button>
          </div>
          {webhookSecret && (
            <div className="text-xs bg-yellow-50 border p-2 mt-2">
              Webhook secret (copy now, shown once): <code>{webhookSecret}</code>
            </div>
          )}
        </section>
      </div>
    </RoleGate>
  );
}