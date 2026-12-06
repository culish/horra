import { Suspense } from "react";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { DbMissing } from "@/components/admin/Gate";
import { Card, DL, Loading, PageTitle } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/forms";
import { resetUserPassword, updateUser } from "../../../actions";
import { requireUser, roleDescriptions, roleLabels, roles } from "@/lib/admin/auth";
import { formatDateTime, getUser } from "@/lib/admin/data";
import { dbProblem } from "@/lib/db";

export const metadata: Metadata = { title: "Edit user" };

export default function EditUserPage({ params }: PageProps<"/admin/users/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/admin/users/[id]">["params"] }) {
  await connection();
  const problem = await dbProblem();
  if (problem) return <DbMissing problem={problem} />;
  const me = await requireUser("manageUsers");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const user = await getUser(id);
  if (!user) notFound();
  return (
    <>
      <p className="mb-2 text-sm">
        <NextLink href="/admin/users" className="text-forest hover:underline">
          ← Kelola user
        </NextLink>
      </p>
      <PageTitle title={user.name} lead={user.email} />
      <div className="grid max-w-5xl gap-6 lg:grid-cols-2">
        <Card title="Data dan peran">
          <ActionForm
            action={updateUser}
            submit="Simpan perubahan"
            fields={[
              { name: "id", label: "", type: "hidden", defaultValue: String(user.id) },
              { name: "name", label: "Nama", required: true, defaultValue: user.name },
              { name: "email", label: "Email", type: "email", required: true, defaultValue: user.email },
              {
                name: "role",
                label: "Peran",
                type: "select",
                defaultValue: user.role,
                options: roles.map((r) => ({ value: r, label: `${roleLabels[r]} – ${roleDescriptions[r]}` })),
              },
              {
                name: "active",
                label: "Aktif (boleh login)",
                type: "checkbox",
                defaultChecked: Boolean(user.active),
                hint:
                  user.id === me.id
                    ? "Anda tidak bisa menonaktifkan akun sendiri."
                    : "Menonaktifkan langsung mengeluarkan user ini dari semua perangkat.",
              },
            ]}
          />
        </Card>
        <div className="space-y-6">
          <Card title="Atur ulang password">
            <ActionForm
              action={resetUserPassword}
              submit="Simpan password baru"
              fields={[
                { name: "id", label: "", type: "hidden", defaultValue: String(user.id) },
                {
                  name: "password",
                  label: "Password baru",
                  type: "password",
                  required: true,
                  hint: "Minimal 10 karakter.",
                  half: true,
                  autoComplete: "new-password",
                },
                {
                  name: "confirm",
                  label: "Ulangi password",
                  type: "password",
                  required: true,
                  half: true,
                  autoComplete: "new-password",
                },
              ]}
            />
          </Card>
          <Card title="Info">
            <DL
              rows={[
                ["Dibuat", formatDateTime(user.created_at)],
                ["Login terakhir", formatDateTime(user.last_login_at)],
              ]}
            />
          </Card>
        </div>
      </div>
    </>
  );
}
