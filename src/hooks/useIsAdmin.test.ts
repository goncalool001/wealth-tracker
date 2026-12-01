import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { isAdminEmail } from '@/hooks/useIsAdmin';

const hashOf = (email: string) => createHash('sha256').update(email).digest('hex');

describe('isAdminEmail', () => {
  const admins = new Set([hashOf('admin@example.com')]);

  it('matches by hash, ignoring case and surrounding spaces', async () => {
    expect(await isAdminEmail(' Admin@Example.com ', admins)).toBe(true);
  });

  it('is false for anyone else or an empty email', async () => {
    expect(await isAdminEmail('someone@example.com', admins)).toBe(false);
    expect(await isAdminEmail('', admins)).toBe(false);
  });

  it('ships only hashes, not addresses', async () => {
    expect(await isAdminEmail('admin@example.com')).toBe(false);
  });
});
