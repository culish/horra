import { dbConfigured, execute } from "@/lib/db";

/**
 * Saves orders, payment updates and inquiries to the database for the staff area (/admin).
 * Best effort: when the database is not configured or fails, the public flow carries on
 * (webhooks and Midtrans still have the data) and the error is logged without personal data.
 */

export type OrderRecord = {
  orderId: string;
  kind: "visa" | "service" | "invoice" | "manual";
  status: string;
  amount: number;
  customer: { name?: string | null; email?: string | null; phone?: string | null };
  description?: string | null;
  reference?: string | null;
  details?: unknown;
  paid?: boolean;
  createdBy?: number | null;
};

const cut = (v: string | null | undefined, n: number) => (v ? String(v).slice(0, n) : null);

export async function recordOrder(o: OrderRecord) {
  if (!dbConfigured()) return false;
  try {
    await execute(
      `INSERT INTO orders (order_id, kind, status, paid, amount, customer_name, customer_email, customer_phone,
         description, reference, details, created_by, paid_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE order_id = order_id`,
      [
        cut(o.orderId, 64),
        o.kind,
        o.status,
        o.paid ? 1 : 0,
        Math.round(o.amount) || 0,
        cut(o.customer.name, 190),
        cut(o.customer.email, 190),
        cut(o.customer.phone, 60),
        cut(o.description, 255),
        cut(o.reference, 120),
        o.details === undefined ? null : JSON.stringify(o.details),
        o.createdBy ?? null,
        o.paid ? new Date() : null,
      ],
    );
    return true;
  } catch (e) {
    console.error(`[records] order ${o.orderId} not saved:`, (e as Error).message);
    return false;
  }
}

/**
 * Applies a Midtrans status update. A retried invoice checkout gets a suffixed order id
 * (<invoice>-<link id>-<attempt>), so it updates the row of the link it came from. A row is
 * created if the order was started before the database existed.
 */
export async function recordPaymentStatus(u: {
  orderId: string;
  kind: string;
  status: string;
  paid: boolean;
  amount: number;
  paymentType?: string | null;
  reference?: string | null;
}) {
  if (!dbConfigured()) return;
  const status = cut(u.status, 30);
  const paymentType = cut(u.paymentType, 60);
  const paid = u.paid ? 1 : 0;
  const set = `status = ?, paid = ?, payment_type = COALESCE(?, payment_type),
    paid_at = IF(? = 1, COALESCE(paid_at, UTC_TIMESTAMP()), paid_at)`;
  try {
    const exact = await execute(`UPDATE orders SET ${set} WHERE order_id = ?`, [
      status,
      paid,
      paymentType,
      paid,
      u.orderId,
    ]);
    if (exact.affectedRows) return;
    if (u.kind === "invoice") {
      // Don't let a later failed retry overwrite a paid row.
      const retry = await execute(
        `UPDATE orders SET ${set} WHERE kind = 'invoice' AND ? LIKE CONCAT(order_id, '-%') AND (paid = 0 OR ? = 1)`,
        [status, paid, paymentType, paid, u.orderId, paid],
      );
      if (retry.affectedRows) return;
    }
    const kind = ["visa", "service", "invoice"].includes(u.kind) ? u.kind : "invoice";
    await execute(
      `INSERT INTO orders (order_id, kind, status, paid, amount, payment_type, reference, paid_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, IF(? = 1, UTC_TIMESTAMP(), NULL))`,
      [cut(u.orderId, 64), kind, status, paid, Math.round(u.amount) || 0, paymentType, cut(u.reference, 120), paid],
    );
  } catch (e) {
    console.error(`[records] status for ${u.orderId} not saved:`, (e as Error).message);
  }
}

export async function recordInquiry(i: {
  variant: string;
  context: string | null;
  language: string;
  page: string | null;
  fields: { name: string; label: string; value: string }[];
}) {
  if (!dbConfigured()) return false;
  const pick = (...names: string[]) => i.fields.find((f) => names.includes(f.name))?.value ?? null;
  try {
    await execute(
      `INSERT INTO inquiries (variant, context, language, name, email, phone, fields, page) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        i.variant,
        cut(i.context, 80),
        i.language,
        cut(pick("fullName", "name"), 190),
        cut(pick("email"), 190),
        cut(pick("phone", "whatsapp"), 60),
        JSON.stringify(i.fields),
        cut(i.page, 200),
      ],
    );
    return true;
  } catch (e) {
    console.error("[records] inquiry not saved:", (e as Error).message);
    return false;
  }
}
