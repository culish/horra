import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { DbMissing } from "@/components/admin/Gate";
import { Card, Loading, PageTitle } from "@/components/admin/ui";
import { ActionForm, type FieldSpec } from "@/components/admin/forms";
import { updateVisaPrices } from "../../actions";
import { requireUser } from "@/lib/admin/auth";
import { dbProblem } from "@/lib/db";
import { getVisaCatalog } from "@/lib/prices";
import { id as messages } from "@/i18n/messages/id";

export const metadata: Metadata = { title: "Harga" };

export default function PricesPage() {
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
  await requireUser("edit");
  const names = messages.apply.visas;
  const catalog = await getVisaCatalog();
  return (
    <>
      <PageTitle
        title="Harga visa"
        lead="Harga per pemohon dalam rupiah. Langsung tampil di website dan dipakai saat checkout online. Kosongkan Express jika visa itu tidak punya layanan express. Diskon Bangladesh 5% tetap dihitung otomatis."
      />
      <Card className="max-w-3xl">
        <ActionForm
          action={updateVisaPrices}
          submit="Simpan harga"
          fields={catalog.flatMap((v): FieldSpec[] => {
            const label = names[v.id as keyof typeof names]?.name ?? v.code;
            return [
              {
                name: `standard:${v.id}`,
                label: `${label} – Standar`,
                type: "number",
                required: true,
                half: true,
                defaultValue: String(v.standard),
              },
              {
                name: `express:${v.id}`,
                label: `${label} – Express`,
                type: "number",
                half: true,
                defaultValue: v.express ? String(v.express) : "",
              },
            ];
          })}
        />
      </Card>
    </>
  );
}
