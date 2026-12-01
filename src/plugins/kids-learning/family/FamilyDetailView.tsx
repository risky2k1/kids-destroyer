import { notFound } from 'next/navigation';
import { House, Pencil } from 'lucide-react';
import { PATHS } from '@/core/routes';
import { PageHeader } from '@/core/ui/PageHeader';
import { Button } from '@/themes/neobrutal/ui/button';
import { NewKidDialog, ParentDialog } from './components/FamilyDialogs';
import { FamilyNameForm } from './components/FamilyNameForm';
import { KidForm } from './components/KidForm';
import { getFamily, parentEmails } from './queries';

export async function FamilyDetailView({ id }: { id: string }) {
  const family = await getFamily(id);
  if (!family) notFound();
  const emails = await parentEmails(family.parents.map((parent) => parent.id));
  const parents = family.parents.map((parent) => ({ ...parent, email: emails[parent.id] ?? '' }));
  return (
    <>
      <PageHeader
        icon={House}
        title={family.name}
        crumbs={[{ href: PATHS.admin.families, label: 'Gia đình' }]}
      />
      <div className="grid gap-6 p-4 md:grid-cols-[20rem_1fr]">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-base border border-border/10 bg-main text-sm font-heading">
              {family.name.slice(0, 1)}
            </span>
            <span className="text-sm font-heading">{family.name}</span>
          </div>
          <FamilyNameForm family={family} />
          <p className="text-sm text-foreground/60">Phụ huynh {parents.length}</p>
          <p className="text-sm text-foreground/60">Các bé {family.kids.length}</p>
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-heading">Phụ huynh · {parents.length}</h2>
              <ParentDialog familyId={family.id}>
                <Button type="button" size="sm" variant="neutral" className="h-7">
                  + Thêm phụ huynh
                </Button>
              </ParentDialog>
            </div>
            {parents.length === 0 ? (
              <p className="text-sm text-foreground/60">Chưa có tài khoản phụ huynh.</p>
            ) : (
              <ul>
                {parents.map((parent) => (
                  <li
                    key={parent.id}
                    className="flex items-center gap-3 border-b border-border/10 py-2 text-sm"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block font-heading">{parent.display_name}</span>
                      <span className="block truncate text-foreground/60">{parent.email}</span>
                    </span>
                    <ParentDialog familyId={family.id} parent={parent}>
                      <Button type="button" size="xs" variant="neutral">
                        <Pencil /> Sửa
                      </Button>
                    </ParentDialog>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-heading">Các bé · {family.kids.length}</h2>
              <NewKidDialog familyId={family.id} grades={family.grades}>
                <Button type="button" size="sm" variant="neutral" className="h-7">
                  + Thêm bé
                </Button>
              </NewKidDialog>
            </div>
            {family.kids.map((kid) => (
              <div key={kid.id} className="border-b border-border/10 pb-3">
                <KidForm familyId={family.id} grades={family.grades} kid={kid} />
              </div>
            ))}
          </section>
        </div>
      </div>
    </>
  );
}
