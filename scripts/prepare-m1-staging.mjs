import { constants, copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const stagingRoot = '.supabase-staging/supabase/migrations';
const sourceSql = readFileSync('supabase/schema.sql', 'utf8');
const seed = sourceSql.search(/^-- SEED DATA\b/m);
if (seed < 0) throw new Error('Seed boundary missing. Leave the staging baseline unmodified.');

mkdirSync(stagingRoot, { recursive: true });
for (const [name, content] of [
  ['20261219_staging_baseline.sql', sourceSql.slice(0, seed).trimEnd() + '\n'],
  ...['20261220_phase1_authorization.sql', '20261222_m1_critical_security.sql'].map((name) => [
    name, readFileSync(`supabase/migrations/${name}`, 'utf8'),
  ]),
]) {
  const path = `${stagingRoot}/${name}`;
  try {
    writeFileSync(path, content, { flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST' || readFileSync(path, 'utf8') !== content) throw error;
  }
}

try {
  copyFileSync('.env.staging.example', '.env.staging.local', constants.COPYFILE_EXCL);
} catch (error) {
  if (error.code !== 'EEXIST') throw error;
}
console.log('Staging migrations and local environment template prepared.');
