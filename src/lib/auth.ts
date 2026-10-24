import type { NextAuthOptions } from 'next-auth';
import { getServerSession } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { authenticateCredentials } from './admission';
import { prisma } from './prisma';

const secret =
  process.env.NEXTAUTH_SECRET ||
  'wedu_prod_9f8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f0a9b8c7d6e';

export const authOptions: NextAuthOptions = {
  session: {
    strategy: 'jwt',
    maxAge: 60 * 60 * 24 * 7,
  },
  pages: {
    signIn: '/login',
    error: '/login',
  },
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('请输入邮箱和密码。');
        }
        const user = await authenticateCredentials({
          email: credentials.email,
          password: credentials.password,
        });
        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          status: user.status,
          sessionVersion: user.sessionVersion,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
        token.role = user.role;
        token.status = user.status;
        token.sessionVersion = user.sessionVersion;
        token.revoked = false;
      }
      if (token.id) {
        const fresh = await prisma.user.findUnique({
          where: { id: String(token.id) },
        });
        if (!fresh || fresh.status !== 'ACTIVE') {
          token.status = 'REVOKED';
          token.revoked = true;
        } else if (!user && token.sessionVersion !== fresh.sessionVersion) {
          token.status = 'REVOKED';
          token.revoked = true;
        } else {
          token.sessionVersion = fresh.sessionVersion;
          token.email = fresh.email;
          token.name = fresh.name;
          token.role = fresh.role;
          token.status = fresh.status;
          token.revoked = false;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (!token.id || token.revoked || token.status === 'REVOKED') {
        return {
          ...session,
          user: {
            id: '',
            email: '',
            name: '',
            role: 'STUDENT',
            status: 'REVOKED',
            sessionVersion: 0,
          },
        };
      }
      const fresh = await prisma.user.findUnique({
        where: { id: String(token.id) },
      });
      if (!fresh || fresh.status !== 'ACTIVE' || fresh.sessionVersion !== token.sessionVersion) {
        return {
          ...session,
          user: {
            id: '',
            email: '',
            name: '',
            role: 'STUDENT',
            status: 'REVOKED',
            sessionVersion: 0,
          },
        };
      }
      session.user = {
        id: fresh.id,
        email: fresh.email,
        name: fresh.name,
        role: fresh.role,
        status: fresh.status,
        sessionVersion: fresh.sessionVersion,
      };
      return session;
    },
  },
  secret,
};

export async function getActiveSessionUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.status !== 'ACTIVE') {
    return null;
  }
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
  });
  if (!dbUser || dbUser.status !== 'ACTIVE') {
    return null;
  }
  return dbUser;
}

export async function requireAdminUser() {
  const user = await getActiveSessionUser();
  if (!user || user.role !== 'ADMIN') {
    return null;
  }
  return user;
}
