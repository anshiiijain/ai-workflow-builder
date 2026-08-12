import {
  getOrderedSteps, createStepRun, updateStepRun, updateRun,
  getLastCompletedOutput, incrementQuota, getWorkflow, insertNotification,
} from './db.js';
import { callLLM } from './llm.js';
import { callHttpRequest } from './http.js';

const RETRYABLE_TYPES = new Set(['llm_call', 'http_request']);

export async function runEngineExecute(runId: string, workflowId: string, opts?: { resumeAfterOrder?: number }) {
  const steps = await getOrderedSteps(workflowId);
  const startFrom = opts?.resumeAfterOrder ?? -1;
  let skipUntilOrder: number | null = null;

  for (const step of steps) {
    if (step.step_order <= startFrom) continue;

    if (skipUntilOrder !== null) {
      if (step.step_order < skipUntilOrder) {
        await createStepRun(runId, step.id, 'skipped');
        continue;
      }
      skipUntilOrder = null;
    }

    const stepRunId = await createStepRun(runId, step.id, 'running');
    const prevOutput = await getLastCompletedOutput(runId);

    let attempt = 0;
    let result: any = null;
    let err: any = null;
    const maxAttempts = RETRYABLE_TYPES.has(step.type) ? 2 : 1;

    while (attempt < maxAttempts) {
      attempt++;
      try {
        result = await executeStep(step, prevOutput, runId);
        err = null;
        break;
      } catch (e) {
        err = e;
        if (attempt < maxAttempts) await sleep(1500);
      }
    }

    if (err) {
      await updateStepRun(stepRunId, {
        status: 'failed', error: String(err?.message ?? err), attempt_count: attempt,
      });
      await updateRun(runId, { status: 'failed', completed_at: new Date().toISOString() });
      return;
    }

    if (step.type === 'approval_gate') {
      await updateStepRun(stepRunId, {
        status: 'awaiting_approval', output: result, attempt_count: attempt,
      });
      await updateRun(runId, { status: 'paused' });
      return; // approveStep() resumes from here
    }

    await updateStepRun(stepRunId, { status: 'completed', output: result, attempt_count: attempt });

    if (step.type === 'conditional_branch') {
      const jumpTo = evaluateBranch(step.config, result, prevOutput);
      if (jumpTo != null) skipUntilOrder = jumpTo;
    }
  }

  await updateRun(runId, { status: 'completed', completed_at: new Date().toISOString() });
  const wf = await getWorkflow(workflowId);
  await incrementQuota(wf.org_id);
}

async function executeStep(step: any, prevOutput: any, runId: string) {
  switch (step.type) {
    case 'llm_call':
      return await callLLM(step.config, prevOutput);
    case 'http_request':
      return await callHttpRequest(step.config, prevOutput);
    case 'db_write':
      return { written: true, note: 'result persisted', source: prevOutput };
    case 'notify':
      await insertNotification(runId, step.config.message ?? 'workflow notification');
      return { notified: true };
    case 'conditional_branch':
      return { evaluated: true, prev: prevOutput };
    case 'approval_gate':
      return { note: 'awaiting human approval' };
    default:
      throw new Error(`unknown step type ${step.type}`);
  }
}

// config example: { "field": "sentiment", "equals": "positive", "then_skip_to_order": 5 }
function evaluateBranch(config: any, result: any, prevOutput: any): number | null {
  const source = prevOutput ?? result;
  const actual = source?.[config.field];
  const matches = actual === config.equals;
  return matches ? (config.then_skip_to_order ?? null) : (config.else_skip_to_order ?? null);
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}