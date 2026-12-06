import { Suspense } from "react";
import NextLink from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { DbMissing } from "@/components/admin/Gate";
import { Card, Loading, PageTitle, tdClass, thClass } from "@/components/admin/ui";
import { Notice } from "@/components/admin/forms";
import { buttonClass } from "@/components/ui/primitives";
import { isRole, requireUser, roleDescriptions, roleLabels, roles } from "@/lib/admin/auth";
import { formatDateTime, listUsers } from "@/lib/admin/data";
import { dbProblem } from "@/lib/db";

export const metadata: Metadata = { title: "Kelola user" };

export default function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <Suspense fallback={<Loading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/users">["searchParams"] }) {
  await connection();
  const problem = await dbProblem();
  if (problem) return <DbMissing problem={problem} />;
  const me = await requireUser("manageUsers");
  const { saved } = await searchParams;
  const users = await listUsers();
  return (
    <>
      <PageTitle
        title="Kelola user"
        lead="Siapa saja yang bisa masuk ke admin, dan apa yang boleh mereka lakukan."
        actions={
          <NextLink href="/admin/users/new" className={buttonClass("primary", undefined, "sm")}>
            Tambah user
          </NextLink>
        }
      />
      {saved && (
        <div className="mb-4">
          <Notice tone="ok">User baru disimpan.</Notice>
        </div>
      )}
      <div className="mb-6 overflow-x-auto rounded-[6px] border border-navy/10 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-navy/10">
              <th className={thClass}>Nama</th>
              <th className={thClass}>Email</th>
              <th className={thClass}>Peran</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Login terakhir</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-navy/5 last:border-0">
                <td className={tdClass}>
                  <NextLink href={`/admin/users/${u.id}`} className="font-semibold text-forest hover:underline">
                    {u.name}
                  </NextLink>
                  {u.id === me.id && <span className="ml-1.5 text-xs text-stone">(Anda)</span>}
                </td>
                <td className={tdClass}>{u.email}</td>
                <td className={tdClass}>{isRole(u.role) ? roleLabels[u.role] : u.role}</td>
                <td className={tdClass}>{u.active ? "Aktif" : <span className="text-stone">Nonaktif</span>}</td>
                <td className={`${tdClass} whitespace-nowrap`}>{formatDateTime(u.last_login_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Card title="Peran dan hak akses" className="max-w-2xl">
        <dl className="space-y-2 text-sm">
          {roles.map((r) => (
            <div key={r}>
              <dt className="inline font-semibold text-navy">{roleLabels[r]}: </dt>
              <dd className="inline text-ink-soft">{roleDescriptions[r]}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </>
  );
}
