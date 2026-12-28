import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const env = process.env;
const stageRef = env.SUPABASE_STAGING_PROJECT_REF;
const productionRef = env.SUPABASE_PRODUCTION_PROJECT_REF;
const url = `https://${stageRef}.supabase.co`;
const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const refPattern = /^[a-z0-9]{20}$/;
const trackedProductionUrl = existsSync('.env.local')
  ? readFileSync('.env.local', 'utf8').match(/^\s*NEXT_PUBLIC_SUPABASE_URL\s*=\s*["']?https:\/\/([a-z0-9]{20})\.supabase\.co\b/m)?.[1]
  : undefined;

if (
  process.argv[2] !== '--confirm-staging' ||
  !refPattern.test(stageRef ?? '') ||
  !refPattern.test(productionRef ?? '') ||
  stageRef === productionRef ||
  (trackedProductionUrl && trackedProductionUrl !== productionRef) ||
  env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '') !== url ||
  !/^sb_publishable_[A-Za-z0-9_-]+$/.test(key ?? '')
) {
  console.error('Staging guard failed. Verify the distinct project refs and publishable configuration.');
  process.exit(1);
}

const client = () => createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
  db: { retry: false },
});

const accounts = [
  { email: 'm1-resident@example.com', role: null, password: env.STAGING_RESIDENT_PASSWORD },
  { email: 'm1-editor@example.com', role: 'editor', password: env.STAGING_EDITOR_PASSWORD },
  { email: 'm1-superadmin@example.com', role: 'super_admin', password: env.STAGING_SUPER_ADMIN_PASSWORD },
];
const marker = `M1 staging smoke ${randomUUID()}`;
const visitor = client();
const sessions = [];
let step = 'Auth and role';
const deniedByPolicy = ({ data, error, status }) =>
  !data?.length && (error ? error.code === '42501' : status >= 200 && status < 300);

async function verify() {
  assert.ok(accounts.every((account) => account.password));
  for (const account of accounts) {
    const supabase = client();
    const login = await supabase.auth.signInWithPassword({ email: account.email, password: account.password });
    assert.ok(!login.error && login.data.user);
    sessions.push({ supabase, role: account.role, id: login.data.user.id });
    const profile = await supabase.from('profiles').select('role').eq('id', login.data.user.id).single();
    assert.ok(!profile.error && profile.data.role === account.role);
  }
  const [resident, editor, admin] = sessions.map((session) => session.supabase);
  step = 'PostgREST publication';
  for (const [supabase, canSeeDraft] of [[visitor, false], [resident, false], [editor, true], [admin, true]]) {
    const posts = await supabase.from('posts').select('slug').in('slug', ['m1-staging-public', 'm1-staging-draft']);
    assert.ok(!posts.error && posts.data.some((post) => post.slug === 'm1-staging-public'));
    assert.equal(posts.data.some((post) => post.slug === 'm1-staging-draft'), canSeeDraft);
  }

  step = 'CMS editor workflow';
  const editorSlug = `m1-smoke-${randomUUID()}`;
  const draft = await editor.from('posts').insert({
    title: 'Synthetic editor draft',
    slug: editorSlug,
    content: 'Disposable staging fixture.',
    status: 'draft',
  }).select('id').single();
  assert.ok(!draft.error && draft.data.id);
  try {
    const revised = await editor.from('posts').update({ title: 'Revised synthetic draft' })
      .eq('id', draft.data.id).select('id').single();
    assert.ok(!revised.error && revised.data.id === draft.data.id);
  } finally {
    const removed = await editor.from('posts').delete().eq('id', draft.data.id).select('id').single();
    assert.ok(!removed.error && removed.data.id === draft.data.id);
  }

  step = 'Complaint RPC and privacy';
  const intake = await visitor.rpc('submit_citizen_complaint', {
    p_name: 'Synthetic visitor',
    p_nik: null,
    p_phone: '08123456789',
    p_title: marker,
    p_description: 'Disposable staging fixture.',
  });
  assert.ok(!intake.error);
  for (const supabase of [visitor, resident, editor]) {
    const denied = await supabase.from('public_complaints').select('id').eq('title', marker);
    assert.ok(deniedByPolicy(denied));
  }
  const complaint = await admin.from('public_complaints').select('status, is_public').eq('title', marker).single();
  assert.ok(!complaint.error && complaint.data.status === 'menunggu' && complaint.data.is_public === false);

  step = 'Settings and account access';
  const identity = await admin.from('site_settings').select('value').eq('key', 'identity').single();
  assert.ok(!identity.error && identity.data);
  for (const supabase of [visitor, resident, editor]) {
    const denied = await supabase.from('site_settings').update({ value: identity.data.value }).eq('key', 'identity').select('key');
    assert.ok(deniedByPolicy(denied));
  }
  const settings = await admin.from('site_settings').update({ value: identity.data.value }).eq('key', 'identity').select('key').single();
  assert.ok(!settings.error && settings.data.key === 'identity');

  const role = await admin.from('profiles').update({ role: null }).eq('id', sessions[0].id).select('id').single();
  assert.ok(!role.error && role.data.id === sessions[0].id);

  step = 'Storage';
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMB/ax7MR8AAAAASUVORK5CYII=', 'base64');
  for (const [supabase, allowed] of [[visitor, false], [resident, false], [editor, true], [admin, true]]) {
    const bucket = supabase.storage.from('desa-media');
    const object = `m1-smoke/${randomUUID()}.png`;
    const uploaded = await bucket.upload(object, image, { contentType: 'image/png' });
    if (!uploaded.error) {
      try {
        assert.ok(allowed);
        const replaced = await bucket.update(object, image, { contentType: 'image/png' });
        assert.ok(!replaced.error);
      } finally {
        const deleted = await (allowed ? bucket : admin.storage.from('desa-media')).remove([object]);
        if (allowed && (deleted.error || deleted.data?.length !== 1)) {
          await admin.storage.from('desa-media').remove([object]);
        }
        assert.ok(!deleted.error && deleted.data?.length === 1);
      }
    } else {
      assert.ok(!allowed && ['401', '403'].includes(String(uploaded.error.statusCode ?? uploaded.error.status)));
    }
  }
}

try {
  await verify();
  console.log('Staging SDK checks passed. The synthetic complaint remains available for the UI check.');
} catch {
  console.error(`Staging SDK checks failed during ${step}. Review the fixture, policies, and sanitized project logs.`);
  process.exitCode = 1;
} finally {
  const signOuts = await Promise.allSettled(sessions.map(({ supabase }) => supabase.auth.signOut()));
  if (signOuts.some((result) => result.status === 'rejected' || result.value.error)) {
    console.error('At least one staging session could not sign out.');
    process.exitCode = 1;
  }
}
