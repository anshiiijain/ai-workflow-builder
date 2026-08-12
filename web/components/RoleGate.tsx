'use client';
import { useRoleInOrg } from '@/lib/roleContext';

export function RoleGate({
  orgId, allow, children,
}: { orgId: string; allow: Array<'owner' | 'editor' | 'viewer'>; children: React.ReactNode }) {
  const role = useRoleInOrg(orgId);
  if (!role || !allow.includes(role)) return null;
  return <>{children}</>;
  // reminder: this only hides UI. Every one of these actions is re-checked
  // server-side in the Action handler — that's the real boundary.
}