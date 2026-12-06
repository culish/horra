import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { DbMissing } from "@/components/admin/Gate";
import { Card, Loading, PageTitle } from "@/components/admin/ui";
import { PaymentLinkCreator } from "@/components/admin/PaymentLinkCreator";
import { Notice } from "@/components/admin/forms";
import { requireUser } from "@/lib/admin/auth";
import { linksConfigured } from "@/lib/payments/links";
import { dbProblem } from "@/lib/db";

export const metadata: Metadata = { title: "Link pembayaran" };

export default function PaymentLinksPage() {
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
      <PageTitle
        title="Buat link pembayaran"
        lead="Masukkan detail invoice yang sudah disepakati dengan pelanggan. Pelanggan membayar jumlah persis itu lewat Midtrans, dan statusnya muncul di halaman Pembayaran."
      />
      <Card className="max-w-2xl">
        {linksConfigured() ? (
          <PaymentLinkCreator />
        ) : (
          <Notice tone="error">
            PAYMENT_LINK_SECRET belum diisi di server, jadi link pembayaran belum bisa dibuat.
          </Notice>
        )}
      </Card>
    </>
  );
}
