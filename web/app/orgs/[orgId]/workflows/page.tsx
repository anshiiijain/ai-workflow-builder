'use client';
import { useQuery, useMutation } from '@apollo/client';
import { use, useState } from 'react';
import { ORG_WORKFLOWS, CREATE_WORKFLOW } from '@/lib/graphql';
import { QuotaBadge } from '@/components/QuotaBadge';
import { RoleGate } from '@/components/RoleGate';
import Link from 'next/link';

export default function WorkflowsPage({
  params,
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = use(params);
  const { data, loading, error, refetch } = useQuery(ORG_WORKFLOWS, {
  variables: { orgId },});
  const [createWorkflow] = useMutation(CREATE_WORKFLOW);
  const [name, setName] = useState('');

  if (loading) return <div className="p-6">Loading…</div>;
  if (error) {
  return (
    <div className="p-6">
      <h1 className="text-xl font-bold">GraphQL Error</h1>
      <pre>{error.message}</pre>
    </div>
  );
}
  return (
    <div className="p-6 space-y-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Workflows</h1>
        <QuotaBadge orgId={orgId} />
      </div>

      <RoleGate orgId={orgId} allow={['owner', 'editor']}>
        <div className="flex gap-2">
          <input className="border p-2 flex-1" placeholder="New workflow name"
            value={name} onChange={(e) => setName(e.target.value)} />
          <button className="bg-black text-white px-4 rounded" onClick={async () => {
            if (!name) return;
            await createWorkflow({ variables: { org_id: orgId, name } });
            setName('');
            refetch();
          }}>Create</button>
        </div>
      </RoleGate>

      <ul className="space-y-2">
        {data.workflows.map((w: any) => (
          <li key={w.id} className="border rounded p-3 flex justify-between items-center">
            <div>
              <div className="font-medium">{w.name}</div>
              <div className="text-xs text-gray-500">
                {w.workflow_steps.length} steps · last run: {w.workflow_runs[0]?.status ?? 'never run'}
              </div>
            </div>
            <div className="flex gap-2 text-sm">
              <Link className="underline" href={`/orgs/${orgId}/workflows/${w.id}/edit`}>Edit</Link>
              <Link className="underline" href={`/orgs/${orgId}/workflows/${w.id}/run`}>Run view</Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}