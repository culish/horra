import { Suspense } from "react";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { DbMissing } from "@/components/admin/Gate";
import { Card, DL, InquiryStatus, Loading, PageTitle } from "@/components/admin/ui";
import { ActionForm, ConfirmButton } from "@/components/admin/forms";
import { Documents } from "@/components/admin/Documents";
import { Notes } from "@/components/admin/Notes";
import { updateInquiryStatus } from "../../../actions";
import { deleteInquiry, updateInquiry } from "../../../record-actions";
import { can, requireUser } from "@/lib/admin/auth";
import { formatDateTime, getInquiry, inquiryFields, inquiryStatuses, variantLabels } from "@/lib/admin/data";
import { dbProblem } from "@/lib/db";

export const metadata: Metadata = { title: "Detail inquiry" };

export default function InquiryDetailPage({ params }: PageProps<"/admin/inquiries/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/admin/inquiries/[id]">["params"] }) {
  await connection();
  const problem = await dbProblem();
  if (problem) return <DbMissing problem={problem} />;
  const user = await requireUser("view");
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const row = await getInquiry(id);
  if (!row) notFound();
  const canEdit = can(user.role, "edit");

  return (
    <>
      <p className="mb-2 text-sm">
        <NextLink href="/admin/inquiries" className="text-forest hover:underline">
          ← Inquiry
        </NextLink>
      </p>
      <PageTitle
        title={row.name ?? "Inquiry"}
        lead={`${variantLabels[row.variant] ?? row.variant} · ${formatDateTime(row.created_at)}`}
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          <Card title="Isi formulir">
            <DL
              rows={inquiryFields(row).map((f) => [
                f.label,
                <span key={f.name} className="whitespace-pre-line">
                  {f.value}
                </span>,
              ])}
            />
          </Card>
          {canEdit && (
            <Card title="Ubah data">
              <ActionForm
                action={updateInquiry}
                submit="Simpan perubahan"
                fields={[
                  { name: "id", label: "", type: "hidden", defaultValue: String(row.id) },
                  ...inquiryFields(row).map((f) => ({
                    name: `f_${f.name}`,
                    label: f.label,
                    type: f.value.length > 80 || f.value.includes("\n") ? ("textarea" as const) : ("text" as const),
                    defaultValue: f.value,
                  })),
                ]}
              />
            </Card>
          )}
          <Card title="Info">
            <DL
              rows={[
                ["Status", <InquiryStatus key="s" status={row.status} />],
                ["Halaman", row.page],
                ["Konteks", row.context],
                ["Bahasa", row.language],
              ]}
            />
          </Card>
        </div>
        <div className="space-y-6">
          {canEdit && (
            <Card title="Ubah status">
              <ActionForm
                action={updateInquiryStatus}
                submit="Simpan status"
                fields={[
                  { name: "id", label: "", type: "hidden", defaultValue: String(row.id) },
                  {
                    name: "status",
                    label: "Status",
                    type: "select",
                    defaultValue: row.status,
                    options: Object.entries(inquiryStatuses).map(([value, label]) => ({ value, label })),
                  },
                ]}
              />
            </Card>
          )}
          <Documents entity="inquiry" id={String(row.id)} canEdit={canEdit} />
          <Notes entity="inquiry" id={String(row.id)} canEdit={canEdit} />
          {can(user.role, "delete") && (
            <ConfirmButton
              action={deleteInquiry}
              fields={{ id: String(row.id) }}
              label="Hapus inquiry ini"
              confirm="Hapus inquiry ini beserta catatan dan dokumennya? Tidak bisa dibatalkan."
            />
          )}
        </div>
      </div>
    </>
  );
}
