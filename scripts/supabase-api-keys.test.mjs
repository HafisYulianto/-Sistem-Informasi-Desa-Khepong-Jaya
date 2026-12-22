import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { createBrowserClient, createServerClient } from '@supabase/ssr';
import { createOperatorAccount } from './setup-admin.mjs';

const projectUrl = 'https://fixture.supabase.co';
const publishableKey = 'sb_publishable_synthetic_fixture';
const secretKey = 'sb_secret_synthetic_fixture';

test('read-only connection smoke script uses the configured project and public key', () => {
  const preload = Buffer.from(`
    import assert from 'node:assert/strict';
    globalThis.fetch = async (input, init) => {
      const url = new URL(input);
      assert.equal(url.origin, process.env.NEXT_PUBLIC_SUPABASE_URL);
      assert.equal(url.pathname, '/rest/v1/site_settings');
      assert.equal(url.searchParams.get('select'), 'key');
      assert.equal(init.method, 'GET');
      assert.equal(new Headers(init.headers).get('apikey'), process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
      return Response.json([{ key: 'identity' }]);
    };
  `).toString('base64');
  const child = spawnSync(process.execPath, [
    '--import', `data:text/javascript;base64,${preload}`,
    'scripts/check-supabase-connection.mjs',
  ], {
    env: {
      ...process.env,
      NEXT_PUBLIC_SUPABASE_URL: projectUrl,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
      SUPABASE_SECRET_KEY: secretKey,
    },
    encoding: 'utf8',
  });
  assert.equal(child.status, 0);
  assert.match(child.stdout, /accepted a read-only request/);
  assert.doesNotMatch(child.stdout + child.stderr, /sb_(publishable|secret)_/);
});

test('installed browser and SSR clients send the publishable key', async () => {
  const requests = [];
  const options = {
    cookies: { getAll: () => [], setAll: () => {} },
    global: {
      fetch: async (input, init) => {
        requests.push(new Headers(init.headers).get('apikey'));
        assert.equal(new URL(input).pathname, '/rest/v1/site_settings');
        return Response.json([{ key: 'identity' }]);
      },
    },
  };
  for (const client of [
    createBrowserClient(projectUrl, publishableKey, { ...options, isSingleton: false }),
    createServerClient(projectUrl, publishableKey, options),
  ]) {
    const { data, error } = await client.from('site_settings').select('key');
    assert.equal(error, null);
    assert.deepEqual(data, [{ key: 'identity' }]);
  }
  assert.deepEqual(requests, [publishableKey, publishableKey]);
});

test('standalone Auth administration uses the secret key without setting a CMS role', async () => {
  const env = {
    SUPABASE_URL: projectUrl,
    SUPABASE_SECRET_KEY: secretKey,
    ADMIN_EMAIL: 'operator@example.invalid',
    ADMIN_PASSWORD: 'synthetic_test_password',
    ADMIN_ROLE: 'super_admin',
  };
  let calls = 0;
  await createOperatorAccount(env, async (input, init) => {
    calls++;
    assert.equal(new URL(input).pathname, '/auth/v1/admin/users');
    assert.equal(new Headers(init.headers).get('apikey'), secretKey);
    assert.deepEqual(JSON.parse(init.body).user_metadata, { full_name: 'Operator Desa' });
    return Response.json({ id: '00000000-0000-0000-0000-000000000001' });
  });
  assert.equal(calls, 1);

  await assert.rejects(
    createOperatorAccount({ ...env, SUPABASE_SECRET_KEY: publishableKey }, async () => {
      assert.fail('Misconfigured admin credentials must be rejected before connecting.');
    }),
    /Set SUPABASE_SECRET_KEY/,
  );
});
