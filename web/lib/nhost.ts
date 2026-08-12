import { createClient } from '@nhost/nhost-js';

export const nhost = createClient({
  subdomain: process.env.NEXT_PUBLIC_NHOST_SUBDOMAIN!,
  region: process.env.NEXT_PUBLIC_NHOST_SUBDOMAIN === 'localhost'
    ? undefined
    : process.env.NEXT_PUBLIC_NHOST_REGION,
});