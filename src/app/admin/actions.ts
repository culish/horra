"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { siteConfig } from "@/config/site";
import { execute, query } from "@/lib/db";
import {
  MIN_PASSWORD,
  checkCredentials,
  endSession,
  endSessionsFor,
  hashPassword,
  isRole,
  requireUser,
  startSession,
  userCount,
  verifyPassword,
} from "@/lib/admin/auth";
import { activeAdminCount, getOrder, inquiryStatuses, manualStatuses } from "@/lib/admin/data";
import { createLinkToken, linksConfigured, validateLinkInput, verifyLinkToken } from "@/lib/payments/links";
import { baseOrderId } from "@/lib/payments/midtrans";
import { recordOrder } from "@/lib/records";
import { EMAIL_RE, SERVICE_LIMITS } from "@/lib/payments/orders";
import { specialApproval, visaCatalog } from "@/content/visa-catalog";

/**
 * Server actions for /admin. Every action checks the signed-in user's permission itself:
 * a hidden button is not a permission.
 */

export type FormState = {
  error?: string;
  errors?: Record<string, string>;
  ok?: string;
  url?: string;
  expiresAt?: string;
  invoice?: string;
  pdf?: string;
};

const str = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" ? v.trim() : "";
};

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

function checkNewPassword(password: string, confirm: string): string | undefined {
  if (password.length < MIN_PASSWORD) return `Minimal ${MIN_PASSWORD} karakter.`;
  if (password.length > 200) return "Terlalu panjang.";
  if (password !== confirm) return "Konfirmasi password tidak sama.";
}

// ---------------------------------------------------------------------------------------------
// Sign in / out / first admin

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Isi email dan password." };
  const result = await checkCredentials(email, password, await clientIp());
  if (!result.ok)
    return {
      error:
        result.reason === "throttled"
          ? "Terlalu banyak percobaan gagal. Coba lagi 15 menit lagi."
          : "Email atau password salah, atau akun dinonaktifkan.",
    };
  await startSession(result.userId);
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

/** Creates the first admin. Only works while there are no users and with ADMIN_SETUP_KEY. */
export async function setupFirstAdmin(_: FormState, form: FormData): Promise<FormState> {
  const key = process.env.ADMIN_SETUP_KEY?.trim();
  if (!key || key.length < 12) return { error: "ADMIN_SETUP_KEY belum diisi di server (minimal 12 karakter)." };
  if ((await userCount()) > 0) redirect("/admin/login");
  if (str(form, "setupKey") !== key) {
    await new Promise((r) => setTimeout(r, 600));
    return { errors: { setupKey: "Kunci setup salah." } };
  }
  const errors: Record<string, string> = {};
  const name = str(form, "name");
  const email = str(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  if (name.length < 2 || name.length > 120) errors.name = "Isi nama.";
  if (!EMAIL_RE.test(email) || email.length > 190) errors.email = "Email tidak valid.";
  const pw = checkNewPassword(password, String(form.get("confirm") ?? ""));
  if (pw) errors.password = pw;
  if (Object.keys(errors).length) return { errors };

  const res = await execute(
    "INSERT INTO users (email, name, role, password_hash) SELECT ?, ?, 'admin', ? FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM users)",
    [email, name, await hashPassword(password)],
  );
  if (!res.affectedRows) redirect("/admin/login");
  await startSession(res.insertId);
  redirect("/admin");
}

// ---------------------------------------------------------------------------------------------
// Users (admin only)

function validateUserFields(form: FormData, withPassword: boolean) {
  const errors: Record<string, string> = {};
  const name = str(form, "name");
  const email = str(form, "email").toLowerCase();
  const role = str(form, "role");
  if (name.length < 2 || name.length > 120) errors.name = "Isi nama (2–120 karakter).";
  if (!EMAIL_RE.test(email) || email.length > 190) errors.email = "Email tidak valid.";
  if (!isRole(role)) errors.role = "Pilih peran.";
  let password = "";
  if (withPassword) {
    password = String(form.get("password") ?? "");
    const pw = checkNewPassword(password, String(form.get("confirm") ?? ""));
    if (pw) errors.password = pw;
  }
  return { errors, name, email, role, password };
}

const isDuplicate = (e: unknown) => (e as { code?: string }).code === "ER_DUP_ENTRY";

export async function createUser(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("manageUsers");
  const v = validateUserFields(form, true);
  if (Object.keys(v.errors).length) return { errors: v.errors };
  try {
    await execute("INSERT INTO users (email, name, role, password_hash) VALUES (?, ?, ?, ?)", [
      v.email,
      v.name,
      v.role,
      await hashPassword(v.password),
    ]);
  } catch (e) {
    if (isDuplicate(e)) return { errors: { email: "Email ini sudah dipakai user lain." } };
    throw e;
  }
  revalidatePath("/admin/users");
  redirect("/admin/users?saved=1");
}

export async function updateUser(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser("manageUsers");
  const id = Number(str(form, "id"));
  if (!Number.isInteger(id) || id < 1) return { error: "User tidak ditemukan." };
  const v = validateUserFields(form, false);
  if (Object.keys(v.errors).length) return { errors: v.errors };
  const active = form.get("active") === "on";

  // Never leave the site without an active admin.
  if ((v.role !== "admin" || !active) && (await activeAdminCount(id)) === 0)
    return { error: "Harus ada minimal satu admin aktif. Jadikan user lain admin terlebih dahulu." };
  if (id === me.id && !active) return { error: "Anda tidak bisa menonaktifkan akun sendiri." };

  try {
    await execute("UPDATE users SET name = ?, email = ?, role = ?, active = ? WHERE id = ?", [
      v.name,
      v.email,
      v.role,
      active ? 1 : 0,
      id,
    ]);
  } catch (e) {
    if (isDuplicate(e)) return { errors: { email: "Email ini sudah dipakai user lain." } };
    throw e;
  }
  if (!active) await endSessionsFor(id);
  revalidatePath("/admin/users");
  return { ok: "Perubahan disimpan." };
}

export async function resetUserPassword(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser("manageUsers");
  const id = Number(str(form, "id"));
  if (!Number.isInteger(id) || id < 1) return { error: "User tidak ditemukan." };
  const password = String(form.get("password") ?? "");
  const pw = checkNewPassword(password, String(form.get("confirm") ?? ""));
  if (pw) return { errors: { password: pw } };
  await execute("UPDATE users SET password_hash = ? WHERE id = ?", [await hashPassword(password), id]);
  if (id !== me.id) await endSessionsFor(id);
  return { ok: "Password baru disimpan. User tersebut perlu login ulang." };
}

export async function changeOwnPassword(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser("view");
  const [row] = await query<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", [me.id]);
  if (!row || !(await verifyPassword(String(form.get("current") ?? ""), row.password_hash)))
    return { errors: { current: "Password lama salah." } };
  const password = String(form.get("password") ?? "");
  const pw = checkNewPassword(password, String(form.get("confirm") ?? ""));
  if (pw) return { errors: { password: pw } };
  await execute("UPDATE users SET password_hash = ? WHERE id = ?", [await hashPassword(password), me.id]);
  // Sign out other devices, keep this one.
  await endSessionsFor(me.id);
  await startSession(me.id);
  return { ok: "Password diganti. Perangkat lain sudah dikeluarkan." };
}

// ---------------------------------------------------------------------------------------------
// Payments

export async function createPaymentLink(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser("edit");
  if (!linksConfigured()) return { error: "PAYMENT_LINK_SECRET belum diisi di server." };
  const result = validateLinkInput({
    invoice: str(form, "invoice") || (await nextInvoiceNumber()),
    amount: str(form, "amount"),
    description: str(form, "description"),
    customerName: str(form, "customerName"),
    customerEmail: str(form, "customerEmail"),
    customerPhone: str(form, "customerPhone"),
    validDays: str(form, "validDays"),
  });
  if (!result.ok) return { errors: result.errors };

  const token = createLinkToken(result.link);
  const verified = verifyLinkToken(token);
  const url = new URL("/pay", siteConfig.url);
  url.searchParams.set("t", token);
  const { link } = result;
  if (verified.ok)
    await recordOrder({
      orderId: baseOrderId(link, verified.linkId),
      kind: "invoice",
      status: "awaiting_payment",
      amount: link.amount,
      customer: { name: link.customerName, email: link.customerEmail, phone: link.customerPhone },
      description: link.description,
      reference: link.invoice,
      details: { link: url.toString(), expiresAt: new Date(link.expiresAt * 1000).toISOString() },
      createdBy: me.id,
    });
  revalidatePath("/admin/payments");
  return {
    url: url.toString(),
    expiresAt: new Date(link.expiresAt * 1000).toISOString(),
    invoice: link.invoice,
    pdf: verified.ok ? `/admin/payments/${encodeURIComponent(baseOrderId(link, verified.linkId))}/invoice` : undefined,
  };
}

// INV-<year>-0001, counting up per year (Jakarta time).
// shortcut: two staff creating a link in the same second can get the same number; add a counter table if that happens.
async function nextInvoiceNumber() {
  const prefix = `INV-${new Date().toLocaleString("en-CA", { timeZone: "Asia/Jakarta", year: "numeric" })}-`;
  const [row] = await query<{ n: number | null }>(
    "SELECT MAX(CAST(SUBSTRING(reference, ?) AS UNSIGNED)) AS n FROM orders WHERE reference LIKE ?",
    [prefix.length + 1, `${prefix}%`],
  );
  return prefix + String(Number(row?.n ?? 0) + 1).padStart(4, "0");
}

/** A payment received outside Midtrans (bank transfer, cash…), or one to track before it is paid. */
export async function createManualOrder(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser("edit");
  const errors: Record<string, string> = {};
  const name = str(form, "customerName");
  const email = str(form, "customerEmail");
  const phone = str(form, "customerPhone");
  const description = str(form, "description");
  const reference = str(form, "reference");
  const status = str(form, "status");
  const amountRaw = str(form, "amount").replace(/[.,\s]/g, "");
  const amount = /^\d+$/.test(amountRaw) ? Number(amountRaw) : NaN;
  if (name.length < 2 || name.length > 190) errors.customerName = "Isi nama pelanggan.";
  if (email && !EMAIL_RE.test(email)) errors.customerEmail = "Email tidak valid.";
  if (description.length < 3 || description.length > 255) errors.description = "Isi keterangan (3–255 karakter).";
  if (reference.length > 120) errors.reference = "Maksimal 120 karakter.";
  if (!Number.isSafeInteger(amount) || amount < 1) errors.amount = "Isi jumlah dalam rupiah, tanpa desimal.";
  if (!(manualStatuses as readonly string[]).includes(status)) errors.status = "Pilih status.";
  if (Object.keys(errors).length) return { errors };

  const orderId = `M-${Date.now().toString(36)}-${randomBytes(2).toString("hex")}`.toUpperCase();
  const saved = await recordOrder({
    orderId,
    kind: "manual",
    status,
    paid: status === "paid",
    amount,
    customer: { name, email: email || null, phone: phone || null },
    description,
    reference: reference || null,
    details: { method: str(form, "method").slice(0, 60) || null },
    createdBy: me.id,
  });
  if (!saved) return { error: "Gagal menyimpan ke database. Coba lagi." };
  const note = str(form, "note");
  if (note)
    await execute("INSERT INTO notes (entity, entity_id, user_id, body) VALUES ('order', ?, ?, ?)", [
      orderId,
      me.id,
      note.slice(0, 5000),
    ]);
  revalidatePath("/admin/payments");
  redirect(`/admin/payments/${encodeURIComponent(orderId)}`);
}

/** Only manual entries: Midtrans orders get their status from Midtrans. */
export async function updateManualStatus(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("edit");
  const id = str(form, "orderId");
  const status = str(form, "status");
  const order = await getOrder(id);
  if (!order || order.kind !== "manual") return { error: "Status hanya bisa diubah untuk entri manual." };
  if (!(manualStatuses as readonly string[]).includes(status)) return { error: "Status tidak valid." };
  const paid = status === "paid" ? 1 : 0;
  await execute(
    "UPDATE orders SET status = ?, paid = ?, paid_at = IF(? = 1, COALESCE(paid_at, UTC_TIMESTAMP()), NULL) WHERE order_id = ?",
    [status, paid, paid, id],
  );
  revalidatePath(`/admin/payments/${encodeURIComponent(id)}`);
  return { ok: "Status disimpan." };
}

// ---------------------------------------------------------------------------------------------
// Notes and inquiries

export async function addNote(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser("edit");
  const entity = str(form, "entity");
  const id = str(form, "entityId");
  const body = str(form, "body");
  if (entity !== "order" && entity !== "inquiry") return { error: "Data tidak dikenal." };
  if (!id || id.length > 64) return { error: "Data tidak dikenal." };
  if (!body) return { errors: { body: "Tulis catatan dulu." } };
  if (body.length > 5000) return { errors: { body: "Maksimal 5.000 karakter." } };
  await execute("INSERT INTO notes (entity, entity_id, user_id, body) VALUES (?, ?, ?, ?)", [entity, id, me.id, body]);
  revalidatePath(entity === "order" ? `/admin/payments/${encodeURIComponent(id)}` : `/admin/inquiries/${id}`);
  return { ok: "Catatan ditambahkan." };
}

export async function updateInquiryStatus(_: FormState, form: FormData): Promise<FormState> {
  await requireUser("edit");
  const id = Number(str(form, "id"));
  const status = str(form, "status");
  if (!Number.isInteger(id) || !(status in inquiryStatuses)) return { error: "Status tidak valid." };
  await execute("UPDATE inquiries SET status = ? WHERE id = ?", [status, id]);
  revalidatePath(`/admin/inquiries/${id}`);
  return { ok: "Status disimpan." };
}

// ---------------------------------------------------------------------------------------------
// Prices

export async function updatePrices(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser("edit");
  const errors: Record<string, string> = {};
  /** A number from the form (dots/commas as thousands separators are ignored for whole numbers). */
  const num = (name: string, min: number, max: number, { optional = false, decimals = false } = {}) => {
    const raw = str(form, name).replace(/\s/g, "");
    if (!raw) {
      if (!optional) errors[name] = "Wajib diisi.";
      return null;
    }
    const n = Number(decimals ? raw.replace(",", ".") : raw.replace(/[.,]/g, ""));
    if (!Number.isFinite(n) || n < min || n > max || (!decimals && !Number.isInteger(n)))
      errors[name] = `Angka ${decimals ? "" : "bulat "}antara ${min.toLocaleString("id-ID")} dan ${max.toLocaleString("id-ID")}.`;
    return n;
  };
  const visas = visaCatalog.map((v) => [
    v.id,
    num(`standard:${v.id}`, 1, 100_000),
    num(`express:${v.id}`, 1, 100_000, { optional: true }),
    me.id,
  ]);
  const settings: [string, string][] = [
    ["usd_rate", String(num("usd_rate", 1_000, 100_000, { decimals: true }))],
    ["usd_rate_auto", form.get("usd_rate_auto") ? "1" : "0"],
    ["usd_rate_margin", String(num("usd_rate_margin", -50, 100, { optional: true, decimals: true }) ?? 0)],
    ...specialApproval.map((c): [string, string] => [
      `surcharge:${c}`,
      String(num(`surcharge:${c}`, 0, 1_000, { optional: true, decimals: true }) ?? 0),
    ]),
  ];
  if (Object.keys(errors).length) return { error: "Periksa angka yang ditandai.", errors };
  await execute(
    "INSERT INTO visa_prices_usd (id, standard, express, updated_by) VALUES ? ON DUPLICATE KEY UPDATE standard = VALUES(standard), express = VALUES(express), updated_by = VALUES(updated_by)",
    [visas],
  );
  await execute("INSERT INTO settings (k, v) VALUES ? ON DUPLICATE KEY UPDATE v = VALUES(v)", [settings]);
  return { ok: "Harga disimpan dan langsung berlaku di website." };
}
