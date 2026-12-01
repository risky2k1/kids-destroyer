import 'server-only';
import { requirePermission } from '@/core/auth/session';
import { createAdminClient } from '@/core/supabase/admin';
import { createClient } from '@/core/supabase/server';
import { familyRow, type FamilyRow } from './lib/familyRow';

const FAMILY_LIST =
  'id, name, profiles!profiles_family_id_fkey(id, display_name), kids!kids_family_id_fkey(display_name, grades!kids_grade_id_fkey(name))';

export async function listFamilies(): Promise<FamilyRow[]> {
  const sb = await createClient();
  const [{ data }, emails] = await Promise.all([
    sb.from('families').select(FAMILY_LIST).order('name'),
    allUserEmails(),
  ]);
  return (data ?? []).map((row) => familyRow(row, emails));
}

/** Family with its parents and kids. Never selects pin_hash. */
export async function getFamily(id: string) {
  const sb = await createClient();
  const [family, parents, kids, grades] = await Promise.all([
    sb.from('families').select('id, name').eq('id', id).maybeSingle(),
    sb.from('profiles').select('id, display_name').eq('family_id', id).order('display_name'),
    sb
      .from('kids')
      .select('id, display_name, avatar, grade_id, pin_locked_until')
      .eq('family_id', id)
      .order('display_name'),
    sb.from('grades').select('id, name').order('sort'),
  ]);
  if (!family.data) return null;
  return {
    ...family.data,
    parents: parents.data ?? [],
    kids: kids.data ?? [],
    grades: grades.data ?? [],
  };
}

/** id → login email for every account (one admin call). Managers only. */
async function allUserEmails(): Promise<Record<string, string>> {
  await requirePermission('families.manage');
  // shortcut: one page of 1000 users; paginate if the app ever has more accounts.
  const { data } = await createAdminClient().auth.admin.listUsers({ perPage: 1000 });
  return Object.fromEntries((data?.users ?? []).map((u) => [u.id, u.email ?? '']));
}

/** Login emails live in auth.users, so this needs the admin client: managers only. */
export async function parentEmails(ids: string[]): Promise<Record<string, string>> {
  await requirePermission('families.manage');
  const admin = createAdminClient();
  const users = await Promise.all(ids.map((id) => admin.auth.admin.getUserById(id)));
  return Object.fromEntries(
    users.flatMap(({ data }) => (data.user ? [[data.user.id, data.user.email ?? '']] : [])),
  );
}

export type FamilyDetail = NonNullable<Awaited<ReturnType<typeof getFamily>>>;

/** Kids visible to the current session (RLS limits a parent to their own family). */
export async function listKidsForFamily(familyId: string) {
  const sb = await createClient();
  const { data } = await sb
    .from('kids')
    .select('id, display_name, avatar')
    .eq('family_id', familyId)
    .order('display_name');
  return data ?? [];
}
