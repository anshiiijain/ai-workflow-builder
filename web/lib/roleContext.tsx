'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { useQuery } from '@apollo/client';
import { nhost } from './nhost';
import { MY_MEMBERSHIPS } from './graphql';

type Membership = { role: 'owner' | 'editor' | 'viewer'; org: { id: string; name: string } };
const RoleContext = createContext<Membership[]>([]);

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(() => nhost.sessionStorage.get() !== null);

  useEffect(() => {
  return nhost.sessionStorage.onChange(() => {
    setReady(nhost.sessionStorage.get() !== null);
  });
}, []);

  const { data } = useQuery(MY_MEMBERSHIPS, { skip: !ready });
  const memberships: Membership[] = data?.org_members ?? [];
  return <RoleContext.Provider value={memberships}>{children}</RoleContext.Provider>;
}

export function useRoleInOrg(orgId: string) {
  const memberships = useContext(RoleContext);
  return memberships.find((m) => m.org.id === orgId)?.role;
}