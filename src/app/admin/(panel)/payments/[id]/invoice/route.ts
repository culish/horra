import { connection } from "next/server";
import { siteConfig } from "@/config/site";
import { requireUser } from "@/lib/admin/auth";
import { formatDateTime, getOrder, orderStatuses } from "@/lib/admin/data";
import { formatRupiah } from "@/lib/payments/links";
import { pdf, wrap, type PdfOp } from "@/lib/pdf";

/** Invoice for one order as a PDF download. */
export async function GET(_: Request, ctx: RouteContext<"/admin/payments/[id]/invoice">) {
  await connection();
  await requireUser("view");
  const order = await getOrder(decodeURIComponent((await ctx.params).id));
  if (!order) return new Response("Not found", { status: 404 });
  const details = (typeof order.details === "string" ? JSON.parse(order.details) : order.details) as {
    link?: string;
    expiresAt?: string;
  } | null;
  const number = order.reference || order.order_id;
  const c = siteConfig.contact;

  const ops: PdfOp[] = [
    { text: siteConfig.legalName, x: 50, y: 780, size: 16, bold: true },
    ...[c.address, `${c.email} · ${c.phone}`, siteConfig.url.replace(/^https?:\/\//, "")].map((t, i) => ({
      text: t,
      x: 50,
      y: 762 - i * 13,
      size: 9,
    })),
    { text: "INVOICE", x: 430, y: 780, size: 22, bold: true },
    { line: [50, 715, 545, 715] },
    { text: "No. invoice", x: 50, y: 690, size: 9 },
    { text: number, x: 150, y: 690, bold: true },
    { text: "Tanggal / Date", x: 50, y: 674, size: 9 },
    { text: formatDateTime(order.created_at), x: 150, y: 674 },
    { text: "Status", x: 50, y: 658, size: 9 },
    { text: order.paid ? "LUNAS / PAID" : (orderStatuses[order.status] ?? order.status), x: 150, y: 658, bold: true },
    { text: "Kepada / Bill to", x: 330, y: 690, size: 9 },
    ...[order.customer_name, order.customer_email, order.customer_phone]
      .filter((t): t is string => Boolean(t))
      .map((t, i) => ({ text: t, x: 330, y: 674 - i * 14, bold: i === 0 })),
    { line: [50, 615, 545, 615] },
    { text: "Keterangan / Description", x: 50, y: 600, size: 9, bold: true },
    { text: "Jumlah / Amount", x: 430, y: 600, size: 9, bold: true },
    { line: [50, 590, 545, 590] },
  ];
  const lines = wrap(order.description || "-", 65);
  lines.forEach((t, i) => ops.push({ text: t, x: 50, y: 572 - i * 14 }));
  let y = 572 - lines.length * 14;
  ops.push(
    { text: formatRupiah(order.amount), x: 430, y: 572 },
    { line: [50, y, 545, y] },
    { text: "Total", x: 330, y: y - 20, size: 12, bold: true },
    { text: formatRupiah(order.amount), x: 430, y: y - 20, size: 12, bold: true },
  );
  y -= 60;
  if (!order.paid && details?.link) {
    ops.push(
      { text: "Bayar online / Pay online (klik / click):", x: 50, y, size: 9 },
      { text: "Bayar sekarang / Pay now", x: 50, y: y - 16, size: 12, bold: true },
      { link: details.link, rect: [48, y - 20, 210, y - 2] },
    );
    if (details.expiresAt)
      ops.push({
        text: `Berlaku sampai / Valid until ${formatDateTime(details.expiresAt)}`,
        x: 50,
        y: y - 32,
        size: 9,
      });
  }
  ops.push({ text: `${siteConfig.legalName} · ${c.email}`, x: 50, y: 40, size: 8 });

  return new Response(new Uint8Array(pdf(ops)), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${number.replace(/[^\w.-]/g, "_")}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
