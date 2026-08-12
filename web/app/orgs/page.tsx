'use client';

import { useQuery } from '@apollo/client';
import { useRouter } from 'next/navigation';
import { MY_MEMBERSHIPS } from '@/lib/graphql';

type Membership = {
  role: 'owner' | 'editor' | 'viewer';
  org: {
    id: string;
    name: string;
  };
};

export default function OrganizationsPage() {
  const router = useRouter();

  const { data, loading, error } = useQuery<{
    org_members: Membership[];
  }>(MY_MEMBERSHIPS);

  if (loading) {
    return <div className="p-8">Loading organizations...</div>;
  }

  if (error) {
    return (
      <div className="p-8">
        <h1 className="text-xl font-bold">Error</h1>
        <p>{error.message}</p>
      </div>
    );
  }

  const memberships = data?.org_members ?? [];

  return (
    <main className="p-8">
      <h1 className="text-3xl font-bold mb-6">
        Your Organizations
      </h1>

      {memberships.length === 0 ? (
        <p>You are not a member of any organization.</p>
      ) : (
        <div className="space-y-4">
          {memberships.map((membership) => (
            <button
              key={membership.org.id}
              onClick={() =>
                router.push(`/orgs/${membership.org.id}/workflows`)
              }
              className="block w-full max-w-md border rounded-lg p-4 text-left hover:bg-gray-50"
            >
              <div className="font-semibold text-lg">
                {membership.org.name}
              </div>

              <div className="text-sm text-gray-500">
                Role: {membership.role}
              </div>
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
