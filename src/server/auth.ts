import 'server-only';
import { randomUUID } from 'node:crypto';
import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { normalizeLoginIdentifier, validPassword } from '@/domain/credentials';
import { admitCredentialAttempt } from './credential-throttle';
import { database } from './database';
import { verifyPassword } from './password';

const signInLimit = 240;
const dummyHash = '$argon2id$v=19$m=19456,t=2,p=1$MWoAaadDeOohrFZF9fIwQA$21Oe4oueEj5Frs6RvUerwkn22AoW7U902lSjtw+N/pQ';

class InvalidCredentialInput extends CredentialsSignin { code = 'invalid_input'; }
class CredentialRateLimit extends CredentialsSignin { code = 'rate_limited'; }
class CredentialServiceError extends CredentialsSignin { code = 'internal_error'; }

export const { handlers, signIn, signOut, auth } = NextAuth({
  pages: { signIn: '/sign-in' },
  session: { strategy: 'jwt' },
  logger: {
    error(error) {
      if (!(error instanceof CredentialsSignin)) {
        console.error({ operation: 'auth', outcome: error.name, correlationId: randomUUID() });
      }
    },
  },
  callbacks: {
    jwt({ token, user }) {
      return user ? { sub: user.id } : token;
    },
    session({ session, token }) {
      return { expires: session.expires, user: { id: token.sub ?? '' } };
    },
  },
  providers: [Credentials({
    credentials: {
      loginIdentifier: { label: 'Index number or admin login' },
      password: { label: 'Password', type: 'password' },
    },
    async authorize(credentials, request) {
      try {
        if (!await admitCredentialAttempt('sign-in', request.headers, signInLimit)) throw new CredentialRateLimit();

        const identifier = typeof credentials.loginIdentifier === 'string'
          ? normalizeLoginIdentifier(credentials.loginIdentifier) : null;
        const password = credentials.password;
        if (!identifier || !validPassword(password)) throw new InvalidCredentialInput();

        const { rows: [account] } = await database().query<{ id: string; password_hash: string }>(`
          SELECT id, password_hash FROM accounts WHERE login_identifier = $1
        `, [identifier]);
        const matches = await verifyPassword(password, account?.password_hash ?? dummyHash);
        return matches && account ? { id: account.id } : null;
      } catch (error) {
        if (error instanceof CredentialsSignin) throw error;
        console.error({ operation: 'sign-in', outcome: 'failed', correlationId: randomUUID() });
        throw new CredentialServiceError();
      }
    },
  })],
});
