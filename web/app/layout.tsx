import { ApolloWrapper } from '@/lib/apollo';
import { RoleProvider } from '@/lib/roleContext';
import './globals.css';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ApolloWrapper>
          <RoleProvider>{children}</RoleProvider>
        </ApolloWrapper>
      </body>
    </html>
  );
}