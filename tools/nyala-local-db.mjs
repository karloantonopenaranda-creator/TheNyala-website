// TheNyala's backend on this computer, for tests and for trying the admin page (tools/admin-demo.mjs): the real Edge
// Functions and the real migrations, on a throwaway in-memory Postgres. Nothing here reaches Supabase.
// Needs once, in the project folder:  npm i --no-save @electric-sql/pglite
import { PGlite } from '@electric-sql/pglite';
import { readdirSync, readFileSync } from 'node:fs';

const at = path => new URL('../' + path, import.meta.url);
export async function startLocal({ origins = 'http://localhost:8080' } = {}) {
  const db = new PGlite();
  // the roles a Supabase project has, with grants on everything new, so the tests can prove what the migrations revoke
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  for (const f of readdirSync(at('supabase/migrations')).sort()) await db.exec(readFileSync(at('supabase/migrations/' + f), 'utf8'));

  const as = (role, sql, params = []) => db.transaction(async tx => { await tx.exec(`set local role ${role}`); return tx.query(sql, params); });
  const state = { down: false }, outside = globalThis.fetch;
  const json = (v, status = 200) => new Response(JSON.stringify(v ?? null), { status });
  async function rest(url, init) { // the few corners of Supabase's data API the functions use, always as service_role
    if (state.down) throw new TypeError('no connection');
    const { pathname, searchParams } = new URL(url), name = pathname.split('/').at(-1), body = init?.body ? JSON.parse(init.body) : {};
    if (!/^nyala_[a-z_]+$/.test(name)) return json({ code: 'local' }, 404);
    try {
      if (pathname.includes('/rpc/')) {
        const keys = Object.keys(body);
        const { rows } = await as('service_role', `select public.${name}(${keys.map((k, i) => `${k.replace(/\W/g, '')} => $${i + 1}`)}) as v`, Object.values(body));
        return rows[0]?.v === '' ? new Response(null, { status: 204 }) : json(rows[0]?.v); // a function that gives nothing back: no body at all
      }
      if (init?.method === 'PATCH') { await as('service_role', `update public.${name} set notified_at = $1 where id = $2`, [body.notified_at, searchParams.get('id').slice(3)]); return json(null); }
      const by = [...searchParams].filter(([k, v]) => /^[a-z_]+$/.test(k) && v.startsWith('eq.')); // column=eq.value, and nothing cleverer
      return json((await as('service_role', `select * from public.${name}${by.length ? ' where ' + by.map(([k], i) => `${k}::text = $${i + 1}`).join(' and ') : ''}`, by.map(([, v]) => v.slice(3)))).rows);
    } catch (e) { return json({ code: e.code, message: e.message }, 400); }
  }
  const env = { SUPABASE_URL: 'http://db.local', SUPABASE_SERVICE_ROLE_KEY: 'eyJlocal-only', NYALA_ORIGINS: origins }, functions = {};
  let handler; const pending = new Set();
  globalThis.fetch = (url, init) => String(url).startsWith('http://db.local/') ? rest(String(url), init) : outside(url, init);
  globalThis.Deno = { env: { get: k => env[k] }, serve: h => { handler = h; } };
  globalThis.EdgeRuntime = { waitUntil: p => { pending.add(p); p.finally(() => pending.delete(p)); } };
  for (const name of ['nyala-submit', 'nyala-admin']) { await import(at(`supabase/functions/${name}/index.ts`)); functions[name] = handler; }

  return {
    db, as, env, state, functions,
    settle: () => Promise.all(pending),
    invite: async (email, name, page = 'http://localhost/admin.html') => (await db.query('select public.nyala_admin_invite($1, $2, $3) as link', [email, name, page])).rows[0].link,
  };
}
