'use client';
import {
  ApolloClient, InMemoryCache, ApolloProvider, HttpLink, split,
} from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { getMainDefinition } from '@apollo/client/utilities';
import { createClient as createWsClient } from 'graphql-ws';
import { nhost } from './nhost';

const httpLink = new HttpLink({ uri: process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL! });

const authLink = setContext(async (_, { headers }) => {
  const token = nhost.sessionStorage.get()?.accessToken;
  return {
    headers: {
      ...headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  };
});

const wsLink = typeof window !== 'undefined'
  ? new GraphQLWsLink(createWsClient({
      url: process.env.NEXT_PUBLIC_HASURA_WS_URL!,
      connectionParams: async () => {
        const token = nhost.sessionStorage.get()?.accessToken;
        return { headers: token ? { Authorization: `Bearer ${token}` } : {} };
      },
    }))
  : null;

const splitLink = typeof window !== 'undefined' && wsLink
  ? split(
      ({ query }) => {
        const def = getMainDefinition(query);
        return def.kind === 'OperationDefinition' && def.operation === 'subscription';
      },
      wsLink,
      authLink.concat(httpLink),
    )
  : authLink.concat(httpLink);

export const apolloClient = new ApolloClient({
  link: splitLink,
  cache: new InMemoryCache(),
});

export function ApolloWrapper({ children }: { children: React.ReactNode }) {
  return <ApolloProvider client={apolloClient}>{children}</ApolloProvider>;
}
