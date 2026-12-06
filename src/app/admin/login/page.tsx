import { Suspense } from "react";
import NextLink from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { AuthShell } from "@/components/admin/AuthShell";
import { LoginForm } from "@/components/admin/AuthForms";
import { DbMissing } from "@/components/admin/Gate";
import { Loading } from "@/components/admin/ui";
import { getSessionUser, userCount } from "@/lib/admin/auth";
import { dbProblem } from "@/lib/db";
import { connection } from "next/server";

export const metadata: Metadata = { title: "Masuk" };
export const instant = false;

export default function LoginPage() {
  return (
    <AuthShell title="Masuk ke admin">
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
  if (await getSessionUser()) redirect("/admin");
  if ((await userCount()) === 0)
    return (
      <p className="text-ink-soft">
        Belum ada user.{" "}
        <NextLink href="/admin/setup" className="font-semibold text-forest underline underline-offset-4">
          Buat admin pertama
        </NextLink>
        .
      </p>
    );
  return <LoginForm />;
}
