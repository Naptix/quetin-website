/**
 * Beheert de profielen van het overzicht. Accounts aanmaken kan enkel met de geheime sleutel, en die mag nooit in de browser
 * komen. Daarom loopt het via deze functie, die bij elke vraag eerst nakijkt wie er belt en welke rol die heeft.
 * De baas mag alles, behalve zichzelf verwijderen of degraderen (zo blijft er altijd een baas). Een medewerker enkel zijn eigen profiel.
 * Wie de extra code (MFA) aanzette, moet die ook hier ingevuld hebben.
 */
import { isLeaked } from './leaked.ts';

const API = Deno.env.get('SUPABASE_URL')!;
const SECRET: string = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!).default;
const MIN_PASSWORD = 10;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface Staff { user_id: string; name: string; role: 'baas' | 'medewerker' }
interface User { id: string; email: string; factors?: { id: string; status: string }[] }
interface Body { action?: string; id?: string; name?: string; email?: string; role?: string; password?: string; current_password?: string }

class Refused extends Error {
  constructor(readonly code: string, readonly status = 400) { super(code); }
}

async function call<T>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const res = await fetch(API + path, {
    method,
    headers: { apikey: SECRET, 'Content-Type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Refused(data?.error_code ?? 'failed', res.status < 500 ? 400 : 502);
  return data as T;
}

const findStaff = async (id: string) =>
  (await call<Staff[]>('GET', `/rest/v1/staff?select=user_id,name,role&user_id=eq.${encodeURIComponent(id)}`))[0];

const hasCode = (user: User) => !!user.factors?.some((f) => f.status === 'verified');
/** Het niveau van de login: aal2 = met extra code. Enkel gebruiken nadat /auth/v1/user het token goedkeurde. */
const levelOf = (token: string) => JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).aal;

async function list() {
  const staff = await call<Staff[]>('GET', '/rest/v1/staff?select=user_id,name,role&order=role,name');
  const users = await Promise.all(staff.map((s) => call<User>('GET', `/auth/v1/admin/users/${s.user_id}`)));
  return staff.map((s, i) => ({ id: s.user_id, name: s.name, role: s.role, email: users[i].email, code: hasCode(users[i]) }));
}

async function readProfile(body: Body) {
  const name = String(body.name ?? '').trim();
  const email = String(body.email ?? '').trim().toLowerCase();
  const password = body.password ? String(body.password) : undefined;
  if (!name || name.length > 80 || !/^\S+@\S+\.\S+$/.test(email)) throw new Refused('invalid');
  if (password !== undefined && password.length < MIN_PASSWORD) throw new Refused('weak_password');
  if (password !== undefined && await isLeaked(password)) throw new Refused('leaked_password');
  return { name, email, password };
}

const readRole = (role?: string) => {
  if (role !== 'baas' && role !== 'medewerker') throw new Refused('invalid');
  return role;
};

async function create(body: Body) {
  const { name, email, password } = await readProfile(body);
  const role = readRole(body.role);
  if (!password) throw new Refused('weak_password');
  const user = await call<User>('POST', '/auth/v1/admin/users', { email, password, email_confirm: true });
  try {
    await call('POST', '/rest/v1/staff', { user_id: user.id, name, role });
  } catch (problem) {
    await call('DELETE', `/auth/v1/admin/users/${user.id}`);
    throw problem;
  }
}

async function update(body: Body, me: User) {
  const { name, email, password } = await readProfile(body);
  const id = body.id!;
  const own = id === me.id;
  const current = own ? me : await call<User>('GET', `/auth/v1/admin/users/${encodeURIComponent(id)}`);
  const login = { ...(email !== current.email && { email, email_confirm: true }), ...(password && { password }) };

  if (Object.keys(login).length) {
    // Wie even achter een aangemelde computer zit, mag het account niet kunnen overnemen.
    if (own) {
      await call('POST', '/auth/v1/token?grant_type=password', { email: me.email, password: String(body.current_password ?? '') })
        .catch((problem) => { throw problem instanceof Refused && problem.status === 400 ? new Refused('wrong_password') : problem; });
    }
    await call('PUT', `/auth/v1/admin/users/${encodeURIComponent(id)}`, login);
  }
  await call('PATCH', `/rest/v1/staff?user_id=eq.${encodeURIComponent(id)}`, { name, ...(!own && { role: readRole(body.role) }) });
}

/** Voor wie zijn gsm kwijt is: zonder extra code aanmelden, en ze daarna opnieuw instellen. */
async function resetCode(id: string) {
  const user = await call<User>('GET', `/auth/v1/admin/users/${encodeURIComponent(id)}`);
  for (const factor of user.factors ?? []) await call('DELETE', `/auth/v1/admin/users/${encodeURIComponent(id)}/factors/${factor.id}`);
}

async function handle(req: Request) {
  const token = req.headers.get('Authorization') ?? '';
  const me = await call<User>('GET', '/auth/v1/user', undefined, { Authorization: token }).catch(() => { throw new Refused('forbidden', 403); });
  const mine = await findStaff(me.id);
  if (!mine || (hasCode(me) && levelOf(token) !== 'aal2')) throw new Refused('forbidden', 403);

  const body = await req.json().catch(() => null) as Body | null;
  if (!body) throw new Refused('invalid');
  const own = body.id === me.id;
  if (mine.role !== 'baas' && !(own && body.action === 'update')) throw new Refused('forbidden', 403);
  // Enkel accounts van de zaak, geen andere gebruikers van het project.
  if (body.action === 'update' || body.action === 'remove' || body.action === 'reset_code') {
    if (!body.id || !(await findStaff(String(body.id)))) throw new Refused('not_found', 404);
  }

  switch (body.action) {
    case 'list': return list();
    case 'create': return create(body);
    case 'update': return update(body, me);
    case 'reset_code':
      if (own) throw new Refused('own_account');
      return resetCode(body.id!);
    case 'remove':
      if (own) throw new Refused('own_account');
      return call('DELETE', `/auth/v1/admin/users/${encodeURIComponent(body.id!)}`);
    default: throw new Refused('invalid');
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  try {
    return Response.json(await handle(req) ?? {}, { headers: CORS });
  } catch (problem) {
    if (problem instanceof Refused) return Response.json({ error: problem.code }, { status: problem.status, headers: CORS });
    console.error(problem);
    return Response.json({ error: 'failed' }, { status: 500, headers: CORS });
  }
});
