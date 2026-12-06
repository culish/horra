import { Suspense } from "react";
import NextLink from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { DbMissing } from "@/components/admin/Gate";
import { Card, Empty, Loading, OrderStatus, PageTitle, idr, tdClass, thClass } from "@/components/admin/ui";
import { Notice } from "@/components/admin/forms";
import { requireUser } from "@/lib/admin/auth";
import { formatDateTime, listOrders, orderKinds, orderSummary } from "@/lib/admin/data";
import { dbProblem } from "@/lib/db";

export const metadata: Metadata = { title: "Ringkasan" };

export default function DashboardPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense fallback={<Loading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  await connection();
  const problem = await dbProblem();
  if (problem) return <DbMissing problem={problem} />;
  const user = await requireUser("view");
  const { denied } = await searchParams;
  const [summary, latest] = await Promise.all([orderSummary(), listOrders({ page: 1 })]);
  const tiles = [
    ["Diterima bulan ini", idr(summary.paidThisMonth)],
    ["Pembayaran lunas", String(summary.paidCount)],
    ["Menunggu pembayaran", String(summary.openCount)],
    ["Inquiry baru", String(summary.newInquiries)],
  ];
  return (
    <>
      <PageTitle title={`Halo, ${user.name}`} lead="Ringkasan pembayaran dan inquiry website." />
      {denied && (
        <div className="mb-6">
          <Notice tone="error">Peran Anda tidak punya akses ke halaman tadi.</Notice>
        </div>
      )}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded-[6px] border border-navy/10 bg-white p-5">
            <p className="text-sm text-stone">{label}</p>
            <p className="mt-1 text-2xl font-semibold text-navy">{value}</p>
          </div>
        ))}
      </div>
      <Card title="Pembayaran terbaru">
        {latest.rows.length === 0 ? (
          <Empty>Belum ada pembayaran tercatat.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-navy/10">
                  <th className={thClass}>Tanggal</th>
                  <th className={thClass}>Pelanggan</th>
                  <th className={thClass}>Jenis</th>
                  <th className={thClass}>Jumlah</th>
                  <th className={thClass}>Status</th>
                </tr>
              </thead>
              <tbody>
                {latest.rows.slice(0, 8).map((o) => (
                  <tr key={o.order_id} className="border-b border-navy/5">
                    <td className={tdClass}>{formatDateTime(o.created_at)}</td>
                    <td className={tdClass}>
                      <NextLink
                        href={`/admin/payments/${encodeURIComponent(o.order_id)}`}
                        className="font-semibold text-forest hover:underline"
                      >
                        {o.customer_name ?? o.order_id}
                      </NextLink>
                    </td>
                    <td className={tdClass}>{orderKinds[o.kind as keyof typeof orderKinds] ?? o.kind}</td>
                    <td className={tdClass}>{idr(o.amount)}</td>
                    <td className={tdClass}>
                      <OrderStatus status={o.status} paid={Boolean(o.paid)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
