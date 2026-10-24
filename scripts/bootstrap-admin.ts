import { bootstrapAdminAccount } from '../src/lib/admission';
import { prisma } from '../src/lib/prisma';

function parseArg(flag: string): string | undefined {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i] === flag && args[i + 1]) {
      return args[i + 1];
    }
    if (args[i].startsWith(`${flag}=`)) {
      return args[i].slice(flag.length + 1);
    }
  }
  return undefined;
}

async function main() {
  const email = parseArg('--email') || process.env.BOOTSTRAP_ADMIN_EMAIL || '';
  const password = parseArg('--password') || process.env.BOOTSTRAP_ADMIN_PASSWORD || '';
  const name = parseArg('--name') || process.env.BOOTSTRAP_ADMIN_NAME || 'WeduLab Admin';

  if (!email || !password) {
    console.error(
      'Usage: npm run bootstrap:admin -- --email <admin@domain.com> --password <min-8-chars> [--name "Admin Name"]\n' +
        'Or set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD environment variables.'
    );
    process.exit(1);
  }

  const admin = await bootstrapAdminAccount({ email, password, name }, prisma);
  console.log(
    JSON.stringify(
      {
        ok: true,
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        status: admin.status,
      },
      null,
      2
    )
  );
  await prisma.$disconnect();
}

main().catch(async (err) => {
  console.error('[bootstrap:admin] Error:', err instanceof Error ? err.message : err);
  await prisma.$disconnect();
  process.exit(1);
});
