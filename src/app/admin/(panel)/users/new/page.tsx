import { Suspense } from "react";
import NextLink from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { DbMissing } from "@/components/admin/Gate";
import { Card, Loading, PageTitle } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/forms";
import { createUser } from "../../../actions";
import { requireUser, roleDescriptions, roleLabels, roles } from "@/lib/admin/auth";
import { dbProblem } from "@/lib/db";

export const metadata: Metadata = { title: "Tambah user" };

export default function NewUserPage() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  await connection();
  const problem = await dbProblem();
  if (problem) return <DbMissing problem={problem} />;
  await requireUser("manageUsers");
  return (
    <>
      <p className="mb-2 text-sm">
        <NextLink href="/admin/users" className="text-forest hover:underline">
          ← Kelola user
        </NextLink>
      </p>
      <PageTitle
        title="Tambah user"
        lead="Berikan email dan password ini ke orangnya. Mereka bisa mengganti password sendiri di Akun saya."
      />
      <Card className="max-w-2xl">
        <ActionForm
          action={createUser}
          submit="Simpan user"
          fields={[
            { name: "name", label: "Nama", required: true, half: true },
            { name: "email", label: "Email", type: "email", required: true, half: true, autoComplete: "off" },
            {
              name: "role",
              label: "Peran",
              type: "select",
              defaultValue: "staff",
              options: roles.map((r) => ({ value: r, label: `${roleLabels[r]} – ${roleDescriptions[r]}` })),
            },
            {
              name: "password",
              label: "Password awal",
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
    </>
  );
}
