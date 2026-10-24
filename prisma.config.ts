import path from 'node:path';
import { defineConfig } from 'prisma/config';

try {
  process.loadEnvFile('.env');
} catch (error) {
  if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error;
}

const provider = (process.env.DATABASE_PROVIDER || '').toLowerCase();
const rawUrl = (process.env.DATABASE_URL || 'file:./dev.db').trim();
const isPostgres =
  provider === 'postgresql' ||
  provider === 'postgres' ||
  rawUrl.startsWith('postgresql://') ||
  rawUrl.startsWith('postgres://');

function resolveSqliteUrl(url: string): string {
  if (!url.startsWith('file:')) return url;
  const rel = url.slice('file:'.length);
  if (rel.startsWith('/') || rel === ':memory:') return url;
  return `file:${path.join(process.cwd(), 'prisma', rel.replace(/^\.\//, ''))}`;
}

export default defineConfig({
  schema: isPostgres
    ? path.join('prisma', 'schema.postgres.prisma')
    : path.join('prisma', 'schema.prisma'),
  migrations: {
    path: isPostgres
      ? path.join('prisma', 'migrations', 'postgresql')
      : path.join('prisma', 'migrations', 'sqlite'),
  },
  datasource: {
    url: isPostgres ? rawUrl : resolveSqliteUrl(rawUrl),
  },
});
