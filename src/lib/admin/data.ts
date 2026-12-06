import { query } from "@/lib/db";

/** Read queries for the staff area. Callers check the user's permission first. */

export type OrderRow = {
  order_id: string;
  kind: string;
  status: string;
  paid: number;
  amount: number;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  description: string | null;
  reference: string | null;
  payment_type: string | null;
  details: unknown;
  created_by: number | null;
  creator_name?: string | null;
  created_at: Date;
  updated_at: Date;
  paid_at: Date | null;
};

export type InquiryRow = {
  id: number;
  variant: string;
  context: string | null;
  language: string | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  fields: { name: string; label: string; value: string }[] | string;
  page: string | null;
  status: string;
  created_at: Date;
};

export type UserRow = {
  id: number;
  email: string;
  name: string;
  role: string;
  active: number;
  created_at: Date;
  last_login_at: Date | null;
};

export type NoteRow = { id: number; body: string; created_at: Date; author: string | null };

export const orderKinds = {
  visa: "Visa",
  service: "Layanan",
  invoice: "Invoice",
  manual: "Manual",
} as const;

/** Midtrans statuses plus the ones staff can set on manual entries. */
export const orderStatuses: Record<string, string> = {
  awaiting_payment: "Menunggu pembayaran",
  pending: "Pending",
  settlement: "Lunas",
  capture: "Lunas",
  paid: "Lunas",
  expire: "Kedaluwarsa",
  cancel: "Dibatalkan",
  deny: "Ditolak",
  failure: "Gagal",
  refund: "Refund",
  partial_refund: "Refund sebagian",
};
export const manualStatuses = ["awaiting_payment", "paid", "cancel", "refund"] as const;

export const inquiryStatuses: Record<string, string> = {
  new: "Baru",
  in_progress: "Diproses",
  done: "Selesai",
  spam: "Spam",
};

export const variantLabels: Record<string, string> = {
  general: "Umum",
  visa: "Visa",
  "business-setup": "Pendirian usaha",
  trading: "Trading",
  travel: "Travel",
};

export const PAGE_SIZE = 25;

export async function listOrders(f: { status?: string; kind?: string; q?: string; page?: number }) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (f.status === "paid") where.push("o.paid = 1");
  else if (f.status === "unpaid") where.push("o.paid = 0");
  if (f.kind && f.kind in orderKinds) {
    where.push("o.kind = ?");
    params.push(f.kind);
  }
  if (f.q) {
    where.push("(o.order_id LIKE ? OR o.customer_name LIKE ? OR o.customer_email LIKE ? OR o.reference LIKE ?)");
    const like = `%${f.q}%`;
    params.push(like, like, like, like);
  }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const page = Math.max(1, f.page ?? 1);
  const [rows, [count]] = await Promise.all([
    query<OrderRow>(`SELECT o.* FROM orders o ${clause} ORDER BY o.created_at DESC LIMIT ? OFFSET ?`, [
      ...params,
      PAGE_SIZE,
      (page - 1) * PAGE_SIZE,
    ]),
    query<{ n: number }>(`SELECT COUNT(*) AS n FROM orders o ${clause}`, params),
  ]);
  return { rows, total: Number(count?.n ?? 0), page };
}

export async function getOrder(id: string) {
  const [row] = await query<OrderRow>(
    "SELECT o.*, u.name AS creator_name FROM orders o LEFT JOIN users u ON u.id = o.created_by WHERE o.order_id = ?",
    [id],
  );
  return row ?? null;
}

export async function orderSummary() {
  const [row] = await query<{ paid_month: number; paid_count: number; unpaid_count: number; total: number }>(
    `SELECT
       COALESCE(SUM(CASE WHEN paid = 1 AND paid_at >= DATE_FORMAT(UTC_TIMESTAMP(), '%Y-%m-01') THEN amount END), 0) AS paid_month,
       COALESCE(SUM(paid = 1), 0) AS paid_count,
       COALESCE(SUM(paid = 0 AND status IN ('awaiting_payment', 'pending')), 0) AS unpaid_count,
       COUNT(*) AS total
     FROM orders`,
  );
  const [inq] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM inquiries WHERE status = 'new'");
  return {
    paidThisMonth: Number(row?.paid_month ?? 0),
    paidCount: Number(row?.paid_count ?? 0),
    openCount: Number(row?.unpaid_count ?? 0),
    newInquiries: Number(inq?.n ?? 0),
  };
}

export async function listInquiries(f: { status?: string; q?: string; page?: number }) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (f.status && f.status in inquiryStatuses) {
    where.push("status = ?");
    params.push(f.status);
  }
  if (f.q) {
    where.push("(name LIKE ? OR email LIKE ? OR phone LIKE ?)");
    const like = `%${f.q}%`;
    params.push(like, like, like);
  }
  const clause = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const page = Math.max(1, f.page ?? 1);
  const [rows, [count]] = await Promise.all([
    query<InquiryRow>(`SELECT * FROM inquiries ${clause} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [
      ...params,
      PAGE_SIZE,
      (page - 1) * PAGE_SIZE,
    ]),
    query<{ n: number }>(`SELECT COUNT(*) AS n FROM inquiries ${clause}`, params),
  ]);
  return { rows, total: Number(count?.n ?? 0), page };
}

export async function getInquiry(id: number) {
  const [row] = await query<InquiryRow>("SELECT * FROM inquiries WHERE id = ?", [id]);
  return row ?? null;
}

export const inquiryFields = (row: InquiryRow) =>
  (typeof row.fields === "string" ? JSON.parse(row.fields) : row.fields) as {
    name: string;
    label: string;
    value: string;
  }[];

export async function listNotes(entity: "order" | "inquiry", id: string) {
  return query<NoteRow>(
    `SELECT n.id, n.body, n.created_at, u.name AS author FROM notes n LEFT JOIN users u ON u.id = n.user_id
     WHERE n.entity = ? AND n.entity_id = ? ORDER BY n.created_at ASC`,
    [entity, id],
  );
}

export async function listUsers() {
  return query<UserRow>(
    "SELECT id, email, name, role, active, created_at, last_login_at FROM users ORDER BY active DESC, name ASC",
  );
}

export async function getUser(id: number) {
  const [row] = await query<UserRow>(
    "SELECT id, email, name, role, active, created_at, last_login_at FROM users WHERE id = ?",
    [id],
  );
  return row ?? null;
}

export async function activeAdminCount(excludeId?: number) {
  const [row] = await query<{ n: number }>(
    "SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND active = 1 AND id <> ?",
    [excludeId ?? 0],
  );
  return Number(row?.n ?? 0);
}

const dt = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});
export const formatDateTime = (d: Date | string | null) => (d ? dt.format(new Date(d)) : "–");
