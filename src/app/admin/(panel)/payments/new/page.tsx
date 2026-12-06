import { Suspense } from "react";
import NextLink from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { DbMissing } from "@/components/admin/Gate";
import { Card, Loading, PageTitle } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/forms";
import { createManualOrder } from "../../../actions";
import { requireUser } from "@/lib/admin/auth";
import { manualStatuses, orderStatuses } from "@/lib/admin/data";
import { dbProblem } from "@/lib/db";

export const metadata: Metadata = { title: "Input pembayaran manual" };

export default function NewPaymentPage() {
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
  return (
    <>
      <p className="mb-2 text-sm">
        <NextLink href="/admin/payments" className="text-forest hover:underline">
          ← Pembayaran
        </NextLink>
      </p>
      <PageTitle
        title="Input pembayaran manual"
        lead="Untuk pembayaran di luar Midtrans, misalnya transfer bank langsung atau tunai, atau tagihan yang ingin dicatat sebelum dibayar."
      />
      <Card className="max-w-2xl">
        <ActionForm
          action={createManualOrder}
          submit="Simpan"
          fields={[
            { name: "customerName", label: "Nama pelanggan", required: true },
            { name: "customerEmail", label: "Email", type: "email", half: true },
            { name: "customerPhone", label: "Telepon", type: "tel", half: true },
            { name: "description", label: "Keterangan", required: true, placeholder: "Pengurusan PT PMA" },
            { name: "amount", label: "Jumlah (IDR)", required: true, placeholder: "15000000", half: true },
            { name: "reference", label: "No. invoice / referensi", half: true },
            {
              name: "status",
              label: "Status",
              type: "select",
              defaultValue: "paid",
              half: true,
              options: manualStatuses.map((s) => ({ value: s, label: orderStatuses[s] })),
            },
            { name: "method", label: "Metode pembayaran", placeholder: "Transfer BCA", half: true },
            { name: "note", label: "Catatan internal", type: "textarea" },
          ]}
        />
      </Card>
    </>
  );
}
