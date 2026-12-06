import { Suspense } from "react";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import type { Metadata } from "next";
import { DbMissing } from "@/components/admin/Gate";
import { Card, DL, Loading, OrderStatus, PageTitle, idr, usd } from "@/components/admin/ui";
import { ActionForm, ConfirmButton } from "@/components/admin/forms";
import { Documents } from "@/components/admin/Documents";
import { Notes } from "@/components/admin/Notes";
import { updateManualStatus } from "../../../actions";
import { deleteOrder, updateOrder } from "../../../record-actions";
import { can, requireUser } from "@/lib/admin/auth";
import { formatDateTime, getOrder, manualStatuses, orderKinds, orderStatuses } from "@/lib/admin/data";
import { dbProblem } from "@/lib/db";

export const metadata: Metadata = { title: "Detail pembayaran" };

const labels: Record<string, string> = {
  fullName: "Nama lengkap",
  nationality: "Kewarganegaraan",
  passportNumber: "Nomor paspor",
  passportExpiry: "Paspor berlaku sampai",
  birthDate: "Tanggal lahir",
  gender: "Jenis kelamin",
  email: "Email",
  phone: "Telepon",
  arrival: "Tanggal kedatangan",
  location: "Lokasi saat mengajukan",
  notes: "Catatan pelanggan",
  method: "Metode pembayaran",
  link: "Link pembayaran",
  expiresAt: "Link berlaku sampai",
  service: "Layanan",
  language: "Bahasa",
};

const show = (v: unknown) =>
  v === null || v === undefined || v === "" ? "–" : typeof v === "object" ? JSON.stringify(v) : String(v);

export default function PaymentDetailPage({ params }: PageProps<"/admin/payments/[id]">) {
  return (
    <Suspense fallback={<Loading />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/admin/payments/[id]">["params"] }) {
  await connection();
  const problem = await dbProblem();
  if (problem) return <DbMissing problem={problem} />;
  const user = await requireUser("view");
  const { id } = await params;
  const order = await getOrder(decodeURIComponent(id));
  if (!order) notFound();
  const details = (typeof order.details === "string" ? JSON.parse(order.details) : order.details) as Record<
    string,
    unknown
  > | null;
  const applicant = details?.applicant as Record<string, unknown> | undefined;
  const visa = details?.visa as { name?: string; tier?: string } | undefined;
  const price = details?.price as
    | { base?: number; surcharge?: number; percent?: number; total?: number; rate?: number; discount?: number }
    | undefined;
  const extra = Object.entries(details ?? {}).filter(([k]) => !["applicant", "visa", "price"].includes(k));
  const canEdit = can(user.role, "edit");

  return (
    <>
      <p className="mb-2 text-sm">
        <NextLink href="/admin/payments" className="text-forest hover:underline">
          ← Pembayaran
        </NextLink>
      </p>
      <PageTitle title={order.customer_name ?? order.order_id} lead={order.description ?? undefined} />
      <p className="mb-4 text-sm">
        <a href={`/admin/payments/${encodeURIComponent(order.order_id)}/invoice`} className="text-forest underline">
          Download invoice (PDF)
        </a>
      </p>
      <div className="grid gap-6 xl:grid-cols-[1fr_24rem]">
        <div className="space-y-6">
          <Card title="Pembayaran">
            <DL
              rows={[
                ["Status", <OrderStatus key="s" status={order.status} paid={Boolean(order.paid)} />],
                ["Jumlah", idr(order.amount)],
                ["Jenis", orderKinds[order.kind as keyof typeof orderKinds] ?? order.kind],
                ["No. order", order.order_id],
                ["Referensi / invoice", order.reference],
                ["Metode (Midtrans)", order.payment_type],
                ["Dibuat", formatDateTime(order.created_at)],
                ["Dibayar", formatDateTime(order.paid_at)],
                ["Diperbarui", formatDateTime(order.updated_at)],
                ["Dibuat oleh", order.creator_name ?? (order.created_by ? "User terhapus" : "Website")],
              ]}
            />
          </Card>
          <Card title="Pelanggan">
            <DL
              rows={[
                ["Nama", order.customer_name],
                [
                  "Email",
                  order.customer_email && (
                    <a href={`mailto:${order.customer_email}`} className="text-forest underline">
                      {order.customer_email}
                    </a>
                  ),
                ],
                [
                  "Telepon",
                  order.customer_phone && (
                    <a href={`tel:${order.customer_phone}`} className="text-forest underline">
                      {order.customer_phone}
                    </a>
                  ),
                ],
              ]}
            />
          </Card>
          {applicant && (
            <Card title={`Data pemohon visa${visa?.name ? ` · ${visa.name}` : ""}`}>
              <DL
                rows={[
                  ...Object.entries(applicant).map(([k, v]) => [labels[k] ?? k, show(v)] as [string, string]),
                  // Visa orders since prices moved to USD carry the rate they were charged at
                  ...(price?.rate
                    ? ([
                        ["Harga", usd(price.base ?? 0)],
                        ...(price.surcharge ? [[`Biaya tambahan (+${price.percent}%)`, usd(price.surcharge)]] : []),
                        ["Total", `${usd(price.total ?? 0)} × kurs ${idr(price.rate)}`],
                      ] as [string, string][])
                    : []),
                  ...(price?.discount ? [["Diskon", idr(price.discount)] as [string, string]] : []),
                ]}
              />
            </Card>
          )}
          {canEdit && (
            <Card title="Ubah data">
              <ActionForm
                action={updateOrder}
                submit="Simpan perubahan"
                fields={[
                  { name: "orderId", label: "", type: "hidden", defaultValue: order.order_id },
                  {
                    name: "customerName",
                    label: "Nama pelanggan",
                    defaultValue: order.customer_name ?? "",
                    half: true,
                  },
                  {
                    name: "customerEmail",
                    label: "Email",
                    type: "email",
                    defaultValue: order.customer_email ?? "",
                    half: true,
                  },
                  {
                    name: "customerPhone",
                    label: "Telepon",
                    type: "tel",
                    defaultValue: order.customer_phone ?? "",
                    half: true,
                  },
                  { name: "reference", label: "Referensi / invoice", defaultValue: order.reference ?? "", half: true },
                  { name: "description", label: "Keterangan", defaultValue: order.description ?? "" },
                  ...(order.kind === "manual"
                    ? [{ name: "amount", label: "Jumlah (Rp)", defaultValue: String(order.amount), half: true }]
                    : []),
                  ...Object.entries(applicant ?? {}).map(([k, v]) => ({
                    name: `a_${k}`,
                    label: labels[k] ?? k,
                    type: k === "notes" ? ("textarea" as const) : ("text" as const),
                    defaultValue: v == null ? "" : String(v),
                    half: k !== "notes",
                  })),
                ]}
              />
              {order.kind !== "manual" && (
                <p className="mt-3 text-sm text-stone">Jumlah dan status pembayaran online mengikuti Midtrans.</p>
              )}
            </Card>
          )}
          {extra.length > 0 && (
            <Card title="Data lain">
              <DL
                rows={extra.map(([k, v]) => [
                  labels[k] ?? k,
                  k === "expiresAt" && typeof v === "string" ? formatDateTime(v) : show(v),
                ])}
              />
            </Card>
          )}
        </div>
        <div className="space-y-6">
          {order.kind === "manual" && canEdit && (
            <Card title="Ubah status">
              <ActionForm
                action={updateManualStatus}
                submit="Simpan status"
                fields={[
                  { name: "orderId", label: "", type: "hidden", defaultValue: order.order_id },
                  {
                    name: "status",
                    label: "Status",
                    type: "select",
                    defaultValue: order.status,
                    options: manualStatuses.map((s) => ({ value: s, label: orderStatuses[s] })),
                  },
                ]}
              />
            </Card>
          )}
          <Documents entity="order" id={order.order_id} canEdit={canEdit} />
          <Notes entity="order" id={order.order_id} canEdit={canEdit} />
          {can(user.role, "delete") && (
            <ConfirmButton
              action={deleteOrder}
              fields={{ orderId: order.order_id }}
              label="Hapus transaksi ini"
              confirm="Hapus transaksi ini beserta catatan dan dokumennya? Tidak bisa dibatalkan."
            />
          )}
        </div>
      </div>
    </>
  );
}
