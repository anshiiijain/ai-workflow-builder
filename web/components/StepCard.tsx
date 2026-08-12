'use client';

const STATUS_COLOR: Record<string, string> = {
  pending: 'bg-gray-200 text-gray-700',
  running: 'bg-blue-200 text-blue-800',
  paused: 'bg-yellow-200 text-yellow-900',
  awaiting_approval: 'bg-yellow-300 text-yellow-900',
  completed: 'bg-green-200 text-green-800',
  failed: 'bg-red-200 text-red-800',
  skipped: 'bg-gray-100 text-gray-400',
};

export function StepCard({ stepRun, onApprove, canApprove }: {
  stepRun: any; onApprove?: () => void; canApprove?: boolean;
}) {
  return (
    <div className="border rounded-lg p-3 flex items-center justify-between">
      <div>
        <div className="font-medium">{stepRun.workflow_step.type} (#{stepRun.workflow_step.step_order})</div>
        {stepRun.error && <div className="text-red-600 text-sm">{stepRun.error}</div>}
        {stepRun.output && (
          <pre className="text-xs text-gray-500 mt-1 max-w-md truncate">
            {JSON.stringify(stepRun.output)}
          </pre>
        )}
      </div>
      <div className="flex items-center gap-2">
        <span className={`text-xs px-2 py-1 rounded-full ${STATUS_COLOR[stepRun.status]}`}>
          {stepRun.status}
        </span>
        {stepRun.status === 'awaiting_approval' && canApprove && (
          <button onClick={onApprove} className="text-xs bg-black text-white px-2 py-1 rounded">
            Approve
          </button>
        )}
      </div>
    </div>
  );
}