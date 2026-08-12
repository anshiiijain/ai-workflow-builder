'use client';
import { useQuery } from '@apollo/client';
import { ORG_USAGE } from '@/lib/graphql';

export function QuotaBadge({ orgId }: { orgId: string }) {
  const { data, loading } = useQuery(ORG_USAGE, { variables: { orgId }, pollInterval: 5000 });
  if (loading || !data?.org_usage_stats?.[0]) return null;
  const u = data.org_usage_stats[0];
  return (
    <div className="text-sm px-3 py-1 rounded-full bg-gray-100 inline-block">
      Quota: {u.quota_used} / {u.quota_limit} · avg run {u.avg_run_duration_seconds ?? '—'}s
    </div>
  );
}