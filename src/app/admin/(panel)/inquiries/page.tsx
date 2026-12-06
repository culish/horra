import { Suspense } from "react";
import NextLink from "next/link";
import { connection } from "next/server";
import type { Metadata } from "next";
import { DbMissing } from "@/components/admin/Gate";
import { Empty, InquiryStatus, Loading, PageTitle, Pagination, tdClass, thClass } from "@/components/admin/ui";
import { inputClass } from "@/components/admin/styles";
import { buttonClass } from "@/components/ui/primitives";
import { requireUser } from "@/lib/admin/auth";
import { formatDateTime, inquiryStatuses, listInquiries, variantLabels } from "@/lib/admin/data";
import { dbProblem } from "@/lib/db";

export const metadata: Metadata = { title: "Inquiry" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

export default function InquiriesPage({ searchParams }: PageProps<"/admin/inquiries">) {
  return (
    <Suspense fallback={<Loading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/admin/inquiries">["searchParams"] }) {
  await connection();
  const problem = await dbProblem();
  if (problem) return <DbMissing problem={problem} />;
  await requireUser("view");
  const sp = await searchParams;
  const f = { status: one(sp.status), q: one(sp.q)?.slice(0, 100) };
  const page = Number(one(sp.page)) || 1;
  const { rows, total } = await listInquiries({ ...f, page });

  return (
    <>
      <PageTitle title="Inquiry" lead="Pesan dari formulir kontak dan konsultasi di website." />
      <form className="mb-4 flex flex-wrap items-end gap-3" role="search">
        <label className="text-sm">
          <span className="mb-1 block font-semibold text-navy">Cari</span>
          <input
            type="search"
            name="q"
            defaultValue={f.q}
            placeholder="Nama, email, telepon"
            className={`${inputClass} w-64`}
          />
        </label>
        <label className="text-sm">
          <span className="mb-1 block font-semibold text-navy">Status</span>
          <select name="status" defaultValue={f.status ?? ""} className={inputClass}>
            <option value="">Semua</option>
            {Object.entries(inquiryStatuses).map(([k, label]) => (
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
        <Empty>Belum ada inquiry yang cocok.</Empty>
      ) : (
        <div className="overflow-x-auto rounded-[6px] border border-navy/10 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-navy/10">
                <th className={thClass}>Tanggal</th>
                <th className={thClass}>Nama</th>
                <th className={thClass}>Kontak</th>
                <th className={thClass}>Topik</th>
                <th className={thClass}>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-navy/5 last:border-0">
                  <td className={`${tdClass} whitespace-nowrap`}>{formatDateTime(r.created_at)}</td>
                  <td className={tdClass}>
                    <NextLink href={`/admin/inquiries/${r.id}`} className="font-semibold text-forest hover:underline">
                      {r.name ?? "(tanpa nama)"}
                    </NextLink>
                  </td>
                  <td className={tdClass}>
                    {r.email}
                    {r.phone && <div className="text-xs text-stone">{r.phone}</div>}
                  </td>
                  <td className={tdClass}>
                    {variantLabels[r.variant] ?? r.variant}
                    {r.context && <div className="text-xs text-stone">{r.context}</div>}
                  </td>
                  <td className={tdClass}>
                    <InquiryStatus status={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination base="/admin/inquiries" page={page} total={total} params={f} />
    </>
  );
}
