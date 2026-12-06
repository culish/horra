"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { execute } from "@/lib/db";
import { requireUser } from "@/lib/admin/auth";
import { getInquiry, getOrder, inquiryFields } from "@/lib/admin/data";
import { EMAIL_RE } from "@/lib/payments/orders";
import { getFile, isFileId, saveFile } from "@/lib/files";
import type { FormState } from "./actions";

/** Edit and delete for payments and inquiries, and their documents. Each action checks permission itself. */

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v.trim() : "";
};
const pathOf = (entity: string, id: string) =>
  entity === "order" ? `/admin/payments/${encodeURIComponent(id)}` : `/admin/inquiries/${id}`;

export async function updateOrder(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("edit");
  const order = await getOrder(str(form, "orderId"));
  if (!order) return { error: "Data tidak ditemukan." };
  const errors: Record<string, string> = {};
  const name = str(form, "customerName");
  const email = str(form, "customerEmail");
  const phone = str(form, "customerPhone");
  const description = str(form, "description");
  const reference = str(form, "reference");
  if (name.length > 190) errors.customerName = "Maksimal 190 karakter.";
  if (email && (!EMAIL_RE.test(email) || email.length > 190)) errors.customerEmail = "Email tidak valid.";
  if (phone.length > 60) errors.customerPhone = "Maksimal 60 karakter.";
  if (description.length > 255) errors.description = "Maksimal 255 karakter.";
  if (reference.length > 120) errors.reference = "Maksimal 120 karakter.";
  let amount = Number(order.amount);
  // Midtrans orders keep the amount that was charged; only manual entries can change it.
  if (order.kind === "manual") {
    const raw = str(form, "amount").replace(/[.,\s]/g, "");
    amount = /^\d+$/.test(raw) ? Number(raw) : NaN;
    if (!Number.isSafeInteger(amount) || amount < 1) errors.amount = "Isi jumlah dalam rupiah, tanpa desimal.";
  }
  if (Object.keys(errors).length) return { errors };

  const details = (typeof order.details === "string" ? JSON.parse(order.details) : order.details) as Record<
    string,
    unknown
  > | null;
  const applicant = details?.applicant as Record<string, unknown> | undefined;
  if (applicant)
    for (const k of Object.keys(applicant)) if (form.has(`a_${k}`)) applicant[k] = str(form, `a_${k}`).slice(0, 1000);

  await execute(
    `UPDATE orders SET customer_name = ?, customer_email = ?, customer_phone = ?, description = ?, reference = ?,
       amount = ?, details = ? WHERE order_id = ?`,
    [
      name || null,
      email || null,
      phone || null,
      description || null,
      reference || null,
      amount,
      details ? JSON.stringify(details) : null,
      order.order_id,
    ],
  );
  revalidatePath(pathOf("order", order.order_id));
  return { ok: "Perubahan disimpan." };
}

export async function updateInquiry(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("edit");
  const row = await getInquiry(Number(str(form, "id")));
  if (!row) return { error: "Data tidak ditemukan." };
  const fields = inquiryFields(row).map((f) =>
    form.has(`f_${f.name}`) ? { ...f, value: str(form, `f_${f.name}`).slice(0, 5000) } : f,
  );
  const pick = (...names: string[]) => fields.find((f) => names.includes(f.name))?.value.slice(0, 190) || null;
  await execute("UPDATE inquiries SET name = ?, email = ?, phone = ?, fields = ? WHERE id = ?", [
    pick("fullName", "name"),
    pick("email"),
    pick("phone", "whatsapp")?.slice(0, 60) ?? null,
    JSON.stringify(fields),
    row.id,
  ]);
  revalidatePath(pathOf("inquiry", String(row.id)));
  return { ok: "Perubahan disimpan." };
}

async function removeRecord(entity: "order" | "inquiry", id: string) {
  await execute("DELETE FROM notes WHERE entity = ? AND entity_id = ?", [entity, id]);
  await execute("DELETE FROM files WHERE entity = ? AND entity_id = ?", [entity, id]);
}

export async function deleteOrder(form: FormData) {
  await requireUser("delete");
  const id = str(form, "orderId");
  await execute("DELETE FROM orders WHERE order_id = ?", [id]);
  await removeRecord("order", id);
  revalidatePath("/admin/payments");
  redirect("/admin/payments?deleted=1");
}

export async function deleteInquiry(form: FormData) {
  await requireUser("delete");
  const id = Number(str(form, "id"));
  await execute("DELETE FROM inquiries WHERE id = ?", [id]);
  await removeRecord("inquiry", String(id));
  revalidatePath("/admin/inquiries");
  redirect("/admin/inquiries?deleted=1");
}

export async function uploadDocument(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser("edit");
  const entity = str(form, "entity");
  const entityId = str(form, "entityId");
  const exists =
    entity === "order" ? await getOrder(entityId) : entity === "inquiry" ? await getInquiry(Number(entityId)) : null;
  if (!exists) return { error: "Data tidak ditemukan." };
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { errors: { file: "Pilih file dulu." } };
  const saved = await saveFile(file, { entity, entityId, label: str(form, "label"), userId: me.id });
  if (!saved.ok)
    return { errors: { file: saved.reason === "size" ? "Maksimal 5 MB." : "Hanya PDF, JPG, PNG atau WebP." } };
  revalidatePath(pathOf(entity, entityId));
  return { ok: `${saved.name} diunggah.` };
}

export async function deleteDocument(form: FormData) {
  await requireUser("edit");
  const id = str(form, "id");
  const file = isFileId(id) ? await getFile(id) : null;
  if (!file) return;
  await execute("DELETE FROM files WHERE id = ?", [id]);
  if (file.entity && file.entity_id) revalidatePath(pathOf(file.entity, file.entity_id));
}
