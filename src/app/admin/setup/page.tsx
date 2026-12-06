import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { AuthShell } from "@/components/admin/AuthShell";
import { SetupForm } from "@/components/admin/AuthForms";
import { DbMissing } from "@/components/admin/Gate";
import { Loading } from "@/components/admin/ui";
import { userCount } from "@/lib/admin/auth";
import { dbProblem } from "@/lib/db";
import { connection } from "next/server";

export const metadata: Metadata = { title: "Admin pertama" };
export const instant = false;

export default function SetupPage() {
  return (
    <AuthShell title="Buat admin pertama">
      <Suspense fallback={<Loading />}>
        <Content />
      </Suspense>
    </AuthShell>
  );
}

async function Content() {
  await connection();
  const problem = await dbProblem();
  if (problem) return <DbMissing problem={problem} />;
  if ((await userCount()) > 0) redirect("/admin/login");
  return (
    <>
      <p className="mb-5 text-sm text-ink-soft">
        Halaman ini hanya bisa dipakai sekali, selama belum ada user. Masukkan kunci dari environment variable{" "}
        <code>ADMIN_SETUP_KEY</code>.
      </p>
      <SetupForm />
    </>
  );
}
