import { Suspense } from "react";
import NextLink from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { DbMissing } from "@/components/admin/Gate";
import { Empty, Loading, OrderStatus, PageTitle, Pagination, idr, tdClass, thClass } from "@/components/admin/ui";
import { inputClass } from "@/components/admin/styles";
import { buttonClass } from "@/components/ui/primitives";
import { can, requireUser } from "@/lib/admin/auth";
import { formatDateTime, listOrders, orderKinds } from "@/lib/admin/data";
import { dbProblem } from "@/lib/db";

export const metadata: Metadata = { title: "Pembayaran" };

type SP = PageProps<"/admin/payments">["searchParams"];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export default function PaymentsPage({ searchParams }: PageProps<"/admin/payments">) {
  return (
    <Suspense fallback={<Loading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: SP }) {
  await connection();
  const problem = await dbProblem();
  if (problem) return <DbMissing problem={problem} />;
  const user = await requireUser("view");
  const sp = await searchParams;
  const f = { status: one(sp.status), kind: one(sp.kind), q: one(sp.q)?.slice(0, 100) };
  const page = Number(one(sp.page)) || 1;
  const { rows, total } = await listOrders({ ...f, page });

  return (
    <>
      <PageTitle
        title="Pembayaran"
        lead="Semua pembayaran dari website (visa, layanan, invoice) dan entri manual. Status Midtrans diperbarui otomatis."
        actions={
          can(user.role, "edit") && (
            <>
              <NextLink href="/admin/payments/new" className={buttonClass("primary", undefined, "sm")}>
                Input pembayaran manual
              </NextLink>
              <NextLink href="/admin/payment-links" className={buttonClass("outline", undefined, "sm")}>
                Buat link pembayaran
              </NextLink>
            </>
          )
        }
      />
      <form className="mb-4 flex flex-wrap items-end gap-3" role="search">
        <label className="text-sm">
          <span className="mb-1 block font-semibold text-navy">Cari</span>
          <input
            type="search"
            name="q"
            defaultValue={f.q}
            placeholder="Nama, email, no. order/invoice"
            className={`${inputClass} w-72`}
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-semibold text-navy">Status</span>
          <select name="status" defaultValue={f.status ?? ""} className={inputClass}>
            <option value="">Semua</option>
            <option value="paid">Lunas</option>
            <option value="unpaid">Belum lunas</option>
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-semibold text-navy">Jenis</span>
          <select name="kind" defaultValue={f.kind ?? ""} className={inputClass}>
            <option value="">Semua</option>
            {Object.entries(orderKinds).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={buttonClass("outline", undefined, "sm")}>
          Terapkan
        </button>
      </form>
      <p className="mb-2 text-sm text-stone">{total} data</p>
      {rows.length === 0 ? (
        <Empty>Tidak ada pembayaran yang cocok.</Empty>
      ) : (
        <div className="overflow-x-auto rounded-[6px] border border-navy/10 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-navy/10">
                <th className={thClass}>Tanggal</th>
                <th className={thClass}>Pelanggan</th>
                <th className={thClass}>Keterangan</th>
                <th className={thClass}>Jenis</th>
                <th className={thClass}>Jumlah</th>
                <th className={thClass}>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.order_id} className="border-b border-navy/5 last:border-0">
                  <td className={`${tdClass} whitespace-nowrap`}>{formatDateTime(o.created_at)}</td>
                  <td className={tdClass}>
                    <NextLink
                      href={`/admin/payments/${encodeURIComponent(o.order_id)}`}
                      className="font-semibold text-forest hover:underline"
                    >
                      {o.customer_name ?? "(tanpa nama)"}
                    </NextLink>
                    <div className="text-xs text-stone">{o.order_id}</div>
                  </td>
                  <td className={tdClass}>{o.description ?? o.reference ?? "–"}</td>
                  <td className={tdClass}>{orderKinds[o.kind as keyof typeof orderKinds] ?? o.kind}</td>
                  <td className={`${tdClass} whitespace-nowrap`}>{idr(o.amount)}</td>
                  <td className={tdClass}>
                    <OrderStatus status={o.status} paid={Boolean(o.paid)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination base="/admin/payments" page={page} total={total} params={f} />
    </>
  );
}
