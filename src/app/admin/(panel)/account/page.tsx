import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { DbMissing } from "@/components/admin/Gate";
import { Card, DL, Loading, PageTitle } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/forms";
import { changeOwnPassword } from "../../actions";
import { requireUser, roleDescriptions, roleLabels } from "@/lib/admin/auth";
import { dbProblem } from "@/lib/db";

export const metadata: Metadata = { title: "Akun saya" };

export default function AccountPage() {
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
  const me = await requireUser("view");
  return (
    <>
      <PageTitle title="Akun saya" />
      <div className="grid max-w-5xl gap-6 lg:grid-cols-2">
        <Card title="Profil">
          <DL
            rows={[
              ["Nama", me.name],
              ["Email", me.email],
              ["Peran", `${roleLabels[me.role]} – ${roleDescriptions[me.role]}`],
            ]}
          />
        </Card>
        <Card title="Ganti password">
          <ActionForm
            action={changeOwnPassword}
            submit="Ganti password"
            fields={[
              {
                name: "current",
                label: "Password lama",
                type: "password",
                required: true,
                autoComplete: "current-password",
              },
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
                label: "Ulangi password baru",
                type: "password",
                required: true,
                half: true,
                autoComplete: "new-password",
              },
            ]}
          />
        </Card>
      </div>
    </>
  );
}
