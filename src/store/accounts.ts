import type { SupabaseClient } from '@supabase/supabase-js';

export const ROLES = ['baas', 'medewerker'] as const;
export type Role = (typeof ROLES)[number];
export interface Account { id: string; name: string; email: string; role: Role; photo?: string; /** Signs in with an extra code from a phone. */ code?: boolean }
/** `current_password` is needed to change your own e-mail address or password. */
export type AccountForm = Omit<Account, 'id' | 'photo' | 'code'> & { password: string; current_password?: string };

const PROBLEMS: Record<string, string> = {
  email_exists: 'Voor dit e-mailadres bestaat al een account.',
  weak_password: 'Kies een wachtwoord van minstens 10 tekens.',
  leaked_password: 'Dit wachtwoord staat in een bekend datalek. Kies een ander.',
  same_password: 'Kies een ander wachtwoord dan het huidige.',
  wrong_password: 'Uw huidige wachtwoord klopt niet.',
  invalid: 'Vul een naam en een geldig e-mailadres in.',
  forbidden: 'U hebt hier geen toegang meer toe. Meld u opnieuw aan.',
  not_found: 'Dit profiel bestaat niet meer.',
};

/** Profiles are managed by a function next to the database (supabase/functions/accounts), which checks who is asking. */
async function call<T>(db: SupabaseClient, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await db.functions.invoke<T>('accounts', { body });
  if (!error) return data as T;
  const answer = await (error as { context?: Response }).context?.json?.().catch(() => null) as { error?: string } | null | undefined;
  throw new Error(PROBLEMS[answer?.error ?? ''] ?? 'Dat is niet gelukt. Controleer de internetverbinding en probeer het opnieuw.');
}

export const accountsApi = (db: SupabaseClient) => ({
  list: () => call<Account[]>(db, { action: 'list' }),
  create: (form: AccountForm) => call<void>(db, { action: 'create', ...form }),
  update: (id: string, form: AccountForm) => call<void>(db, { action: 'update', id, ...form }),
  resetCode: (id: string) => call<void>(db, { action: 'reset_code', id }),
  remove: (id: string) => call<void>(db, { action: 'remove', id }),
});
