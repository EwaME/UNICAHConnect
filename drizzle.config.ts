import './scripts/load-env';
import type { Config } from 'drizzle-kit';

export default {
  schema: './src/lib/db/schema/index.ts',
  out: './drizzle/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: (process.env.DATABASE_MIGRATION_URL || process.env.DATABASE_URL)!,
  },
} satisfies Config;
