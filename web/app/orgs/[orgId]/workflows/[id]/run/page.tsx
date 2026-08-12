'use client';

import { use, useState } from 'react';
import { useMutation, useQuery, useSubscription } from '@apollo/client';
import Link from 'next/link';
import {
  ORG_WORKFLOWS,
  TRIGGER_RUN,
  APPROVE_STEP,
  STEP_PROGRESS_SUB,
} from '@/lib/graphql';

type Props = {
  params: Promise<{
    orgId: string;
    id: string;
  }>;
};

export default function RunWorkflowPage({ params }: Props) {
  const { orgId, id } = use(params);

  const [runId, setRunId] = useState<string | null>(null);
//   const [runStatus, setRunStatus] = useState<string | null>(null);

  const { data, loading } = useQuery(ORG_WORKFLOWS, {
    variables: { orgId },
  });

  const [triggerRun, { loading: starting }] = useMutation(TRIGGER_RUN);
  const [approveStep, { loading: approving }] = useMutation(APPROVE_STEP);

  const workflow = data?.workflows?.find((w: any) => w.id === id);

  const { data: progressData, error: progressError } = useSubscription(
    STEP_PROGRESS_SUB,
    {
      variables: { runId },
      skip: !runId,
    }
  );



  if (loading) {
    return <div className="p-6">Loading workflow...</div>;
  }

  if (!workflow) {
    return <div className="p-6">Workflow not found.</div>;
  }

  async function startRun() {
    try {
      const result = await triggerRun({
        variables: {
          workflow_id: id,
        },
      });

      const newRunId = result.data?.triggerWorkflowRun?.run_id;

      if (!newRunId) {
        throw new Error('No run_id returned from triggerWorkflowRun');
      }

      setRunId(newRunId);
      
    } catch (error: any) {
      alert(error.message);
    }
  }

  const stepRuns = progressData?.step_runs ?? [];

const hasFailed = stepRuns.some(
  (step: any) => step.status === 'failed'
);

const waiting = stepRuns.some(
  (step: any) => step.status === 'awaiting_approval'
);

const allCompleted =
  stepRuns.length > 0 &&
  stepRuns.every(
    (step: any) =>
      step.status === 'completed' || step.status === 'skipped'
  );

const runStatus =
  hasFailed
    ? 'failed'
    : waiting
      ? 'paused'
      : allCompleted
        ? 'completed'
        : 'running';
async function handleApprove(stepRunId: string) {
  try {
    await approveStep({
      variables: {
        step_run_id: stepRunId,
      },
    });
  } catch (error: any) {
    alert(error.message);
  }
}
  return (
    <main className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href={`/orgs/${orgId}/workflows`}
            className="text-sm underline"
          >
            ← Back to workflows
          </Link>

          <h1 className="text-2xl font-semibold mt-2">
            {workflow.name}
          </h1>
        </div>

        <button
          className="bg-black text-white px-4 py-2 rounded disabled:opacity-50"
          onClick={startRun}
          disabled={starting || !!runId}
        >
          {starting ? 'Starting...' : runId ? 'Run started' : 'Start Run'}
        </button>
      </div>

      {runId && (
        <div className="border rounded p-4 space-y-2">
          <div>
            <span className="font-medium">Run ID:</span>{' '}
            <code className="text-xs">{runId}</code>
          </div>

          <div>
            <span className="font-medium">Status:</span>{' '}
            {runStatus ?? 'running'}
          </div>
        </div>
      )}

      {progressError && (
        <div className="border border-red-300 rounded p-4 text-red-700">
          Subscription error: {progressError.message}
        </div>
      )}

      {runId && (
        <section>
          <h2 className="font-medium mb-3">Step Progress</h2>

          {stepRuns.length === 0 ? (
            <p className="text-sm text-gray-500">
              Waiting for step execution...
            </p>
          ) : (
            <ol className="space-y-2">
              {stepRuns.map((stepRun: any) => (
                <li
                  key={stepRun.id}
                  className="border rounded p-3"
                >
                  <div className="flex justify-between">
                    <span className="font-medium">
                      #{stepRun.workflow_step?.step_order}{' '}
                      {stepRun.workflow_step?.type}
                    </span>

                    <span>{stepRun.status}</span>
                  </div>

                  <div className="text-xs text-gray-500 mt-1">
                    Attempts: {stepRun.attempt_count}
                  </div>

                  {stepRun.error && (
                    <pre className="text-xs text-red-400 bg-gray-900 p-3 mt-2 rounded whitespace-pre-wrap">
                      {stepRun.error}
                    </pre>
                  )}

                  {stepRun.output && (
  <pre className="text-xs bg-gray-900 text-gray-100 p-3 mt-2 rounded overflow-auto">
    {JSON.stringify(stepRun.output, null, 2)}
  </pre>
)}

{stepRun.status === 'awaiting_approval' && (
  <button
    className="bg-black text-white px-4 py-2 rounded mt-3 disabled:opacity-50"
    disabled={approving}
    onClick={() => handleApprove(stepRun.id)}
  >
    {approving ? 'Approving...' : 'Approve'}
  </button>
)}
                </li>
              ))}
            </ol>
          )}
        </section>
      )}
    </main>
  );
}